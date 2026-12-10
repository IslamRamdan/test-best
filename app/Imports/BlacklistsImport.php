<?php

namespace App\Imports;

use App\Models\Blacklist;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithCustomValueBinder;
use PhpOffice\PhpSpreadsheet\Cell\Cell;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Cell\DefaultValueBinder;
use PhpOffice\PhpSpreadsheet\Shared\Date;

class BlacklistsImport extends DefaultValueBinder implements ToCollection, WithCustomValueBinder
{
    private array $columnMap = [];

    /**
     * قراءة الخلايا الرقمية الطويلة (14 رقم) كنص صريح لمنع تقريب Excel/PHP
     */
    public function bindValue(Cell $cell, $value)
    {
        if (is_numeric($value)) {
            $formatted = trim((string) $cell->getFormattedValue());
            $digits = preg_replace('/\D+/', '', $formatted);

            // لو الرقم 14 خانة (أو رقم طويل عموماً)، احفظه كـ String بدون تقريب
            if (strlen($digits) >= 10) {
                $cell->setValueExplicit($digits, DataType::TYPE_STRING);
                return true;
            }
        }

        return parent::bindValue($cell, $value);
    }

    public function collection(Collection $rows)
    {
        if ($rows->isEmpty()) {
            return;
        }

        $startIndex = 0;

        // 1. محاولة اكتشاف صف العناوين
        foreach ($rows->take(5) as $index => $row) {
            $detected = $this->detectHeaderColumns($row->toArray());
            if (count($detected) >= 1) {
                $this->columnMap = $detected;
                $startIndex = $index + 1;
                break;
            }
        }

        // 2. تحليل محتوى الأعمدة لاكتشاف أي عمود ناقص (خاصة عمود الـ 14 رقم)
        $sampleRows = $rows->slice($startIndex, 25)->map(fn($r) => $r->toArray())->values()->all();
        $this->inferMissingColumnsFromData($sampleRows);

        // 3. استيراد كل الصفوف بناءً على الخريطة المؤكدة
        for ($i = $startIndex; $i < $rows->count(); $i++) {
            $cells = $rows[$i]->toArray();
            $record = $this->mapRowToRecord($cells);

            if (
                $record['full_name'] ||
                $record['national_id'] ||
                $record['passport_number'] ||
                $record['birth_date']
            ) {
                Blacklist::create($record);
            }
        }
    }

    private function detectHeaderColumns(array $row): array
    {
        $map = [];

        $patterns = [
            'national_id' => [
                'national_id',
                'national id',
                'nid',
                'id_number',
                'id no',
                'ssn',
                'identity',
                'الرقم القومي',
                'رقم قومي',
                'رقم الهوية',
                'الهوية',
                'البطاقة',
                'رقم البطاقة',
            ],
            'passport_number' => [
                'passport',
                'passport_number',
                'passport number',
                'passport_no',
                'passport no',
                'رقم الجواز',
                'جواز السفر',
                'رقم جواز السفر',
                'الجواز',
            ],
            'birth_date' => [
                'birth_date',
                'birth date',
                'dob',
                'date_of_birth',
                'date of birth',
                'birthday',
                'تاريخ الميلاد',
                'الميلاد',
                'تاريخ ميلاد',
            ],
            'full_name' => [
                'name',
                'full_name',
                'fullname',
                'full name',
                'client_name',
                'الاسم',
                'الاسم الكامل',
                'الاسم الثلاثي',
                'الاسم الرباعي',
                'اسم الشخص',
                'اسم العميل',
            ],
        ];

        foreach ($row as $colIndex => $value) {
            $normalized = $this->normalizeText($value);
            if ($normalized === '') {
                continue;
            }

            foreach ($patterns as $field => $keywords) {
                if (isset($map[$field])) {
                    continue;
                }

                foreach ($keywords as $keyword) {
                    $normKeyword = $this->normalizeText($keyword);
                    if ($normalized === $normKeyword || str_contains($normalized, $normKeyword)) {
                        $map[$field] = $colIndex;
                        break 2;
                    }
                }
            }
        }

        return $map;
    }

    /**
     * فحص عينة من الصفوف لتحديد مكان كل عمود تلقائياً من شكل بياناته
     */
    private function inferMissingColumnsFromData(array $sampleRows): void
    {
        if (empty($sampleRows)) {
            return;
        }

        $maxCols = max(array_map('count', $sampleRows));
        $usedCols = array_values($this->columnMap);

        for ($col = 0; $col < $maxCols; $col++) {
            if (in_array($col, $usedCols, true)) {
                continue;
            }

            $scores = [
                'national_id' => 0,
                'birth_date' => 0,
                'passport_number' => 0,
                'full_name' => 0,
            ];
            $nonEmpty = 0;

            foreach ($sampleRows as $row) {
                $val = $row[$col] ?? null;
                $str = $this->cleanString($val);
                if ($str === null) {
                    continue;
                }
                $nonEmpty++;

                if ($this->extract14DigitId($val) !== null) {
                    $scores['national_id']++;
                } elseif ($this->parseDate($val) !== null) {
                    $scores['birth_date']++;
                } elseif ($this->isPassportFormat($str)) {
                    $scores['passport_number']++;
                } elseif ($this->isNameFormat($str)) {
                    $scores['full_name']++;
                }
            }

            if ($nonEmpty === 0) {
                continue;
            }

            // اختيار النوع صاحب أعلى تطابق في هذا العمود
            arsort($scores);
            $bestField = array_key_first($scores);
            $bestScore = $scores[$bestField];

            if ($bestScore > 0 && !isset($this->columnMap[$bestField])) {
                $this->columnMap[$bestField] = $col;
                $usedCols[] = $col;
            }
        }
    }

    private function mapRowToRecord(array $cells): array
    {
        $record = [
            'full_name' => null,
            'national_id' => null,
            'passport_number' => null,
            'birth_date' => null,
        ];

        $usedIndexes = [];

        foreach ($this->columnMap as $field => $colIndex) {
            if (!array_key_exists($colIndex, $cells)) {
                continue;
            }

            $raw = $cells[$colIndex];

            if ($field === 'national_id') {
                $record['national_id'] = $this->extract14DigitId($raw);
                $usedIndexes[] = $colIndex;
            } elseif ($field === 'birth_date') {
                $record['birth_date'] = $this->parseDate($raw);
                $usedIndexes[] = $colIndex;
            } elseif ($field === 'passport_number') {
                $val = $this->cleanString($raw);
                $record['passport_number'] = $val ? strtoupper($val) : null;
                $usedIndexes[] = $colIndex;
            } elseif ($field === 'full_name') {
                $record['full_name'] = $this->cleanString($raw);
                $usedIndexes[] = $colIndex;
            }
        }

        // فحص احتياطي لأي خلية متبقية في الصف لو عمود معين فاضي
        foreach ($cells as $colIndex => $raw) {
            if (in_array($colIndex, $usedIndexes, true)) {
                continue;
            }

            $str = $this->cleanString($raw);
            if ($str === null) {
                continue;
            }

            if (!$record['national_id']) {
                $nid = $this->extract14DigitId($raw);
                if ($nid !== null) {
                    $record['national_id'] = $nid;
                    continue;
                }
            }

            if (!$record['birth_date']) {
                $date = $this->parseDate($raw);
                if ($date !== null) {
                    $record['birth_date'] = $date;
                    continue;
                }
            }

            if (!$record['passport_number'] && $this->isPassportFormat($str)) {
                $record['passport_number'] = strtoupper($str);
                continue;
            }

            if (!$record['full_name'] && $this->isNameFormat($str)) {
                $record['full_name'] = $str;
            }
        }

        return $record;
    }

    /**
     * استخراج الرقم القومي بشرط أن يكون 14 رقماً بالضبط
     */
    private function extract14DigitId($value): ?string
    {
        if ($value === null) {
            return null;
        }

        if (is_float($value) || (is_string($value) && preg_match('/^\d+(\.\d+)?[eE][+\-]?\d+$/', trim($value)))) {
            $str = sprintf('%.0f', (float) $value);
        } else {
            $str = trim((string) $value);
        }

        // تحويل الأرقام العربية الهندية (٠١٢٣٤٥٦٧٨٩) إلى إنجليزية إن وجدت
        $str = strtr($str, [
            '٠' => '0',
            '١' => '1',
            '٢' => '2',
            '٣' => '3',
            '٤' => '4',
            '٥' => '5',
            '٦' => '6',
            '٧' => '7',
            '٨' => '8',
            '٩' => '9',
        ]);

        // إزالة المسافات والشرطات فقط، والتأكد أنه لا يحتوي على حروف
        $cleaned = preg_replace('/[\s\-]+/', '', $str);

        if (preg_match('/^\d{14}$/', $cleaned)) {
            return $cleaned;
        }

        return null;
    }

    private function isPassportFormat(string $str): bool
    {
        return !str_contains($str, ' ')
            && preg_match('/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z0-9\-]{5,15}$/', $str) === 1;
    }

    private function isNameFormat(string $str): bool
    {
        // يحتوي على حروف وليس رقماً بحتاً
        return preg_match('/[\p{L}]/u', $str) === 1 && !preg_match('/^\d+$/', $str);
    }

    private function normalizeText($value): string
    {
        if ($value === null) {
            return '';
        }

        $str = mb_strtolower(trim((string) $value), 'UTF-8');
        $str = str_replace(['أ', 'إ', 'آ', 'ة', '_', '-'], ['ا', 'ا', 'ا', 'ه', ' ', ' '], $str);
        return preg_replace('/\s+/u', ' ', $str);
    }

    private function cleanString($value): ?string
    {
        if ($value === null) {
            return null;
        }

        $trimmed = trim((string) $value);
        return ($trimmed === '' || $trimmed === '-') ? null : $trimmed;
    }

    private function parseDate($value): ?string
    {
        if ($value === null || trim((string) $value) === '') {
            return null;
        }

        // استبعاد الأرقام الطويلة (مثل الرقم القومي 14 رقم) فوراً
        $digitsOnly = preg_replace('/\D+/', '', (string) $value);
        if (strlen($digitsOnly) >= 10) {
            return null;
        }

        if (is_numeric($value)) {
            $num = (float) $value;
            if ($num < 1 || $num > 47000) {
                return null;
            }

            try {
                return Date::excelToDateTimeObject($num)->format('Y-m-d');
            } catch (\Throwable $e) {
                return null;
            }
        }

        $str = trim((string) $value);
        if (!preg_match('/[\d\/\-\.]/', $str)) {
            return null;
        }

        try {
            $date = Carbon::parse($str);
            $year = (int) $date->format('Y');
            if ($year < 1900 || $year > (int) date('Y')) {
                return null;
            }
            return $date->format('Y-m-d');
        } catch (\Throwable $e) {
            return null;
        }
    }
}
