<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;

class Blacklist extends Model
{
    use HasFactory;

    protected $table = 'blacklists';

    protected $fillable = [
        'full_name',
        'national_id',
        'passport_number',
        'birth_date',
    ];

    protected function casts(): array
    {
        return [
            'birth_date' => 'date',
        ];
    }

    /**
     * تطبيع النص العربي: توحيد الحروف، إزالة التشكيل والهمزات والمسافات الزائدة
     */
    public static function normalizeArabic(?string $text): string
    {
        if (!$text) {
            return '';
        }

        $str = mb_strtolower(trim($text), 'UTF-8');

        // إزالة التشكيل وعلامات التطويل
        $str = preg_replace('/[\x{064B}-\x{065F}\x{0670}ـ]/u', '', $str);

        // توحيد الحروف المتشابهة في الكتابة العربية
        $str = str_replace(
            ['أ', 'إ', 'آ', 'ٱ', 'ة', 'ى', 'ؤ', 'ئ'],
            ['ا', 'ا', 'ا', 'ا', 'ه', 'ي', 'و', 'ي'],
            $str
        );

        // توحيد "عبد الـ" عند التصاقها مثل "عبدالله" -> "عبد الله"
        $str = preg_replace('/\bعبد(ال[^\s]+)/u', 'عبد $1', $str);

        // إزالة أي رموز غير الحروف والأرقام والمسافات
        $str = preg_replace('/[^\p{L}\p{N}\s]/u', ' ', $str);

        return preg_replace('/\s+/u', ' ', trim($str));
    }

    /**
     * استخراج كل مقاطع الـ 3 أسماء المتتالية من الاسم الكامل
     * مثال: "أحمد محمد علي حسن" => ["احمد محمد علي", "محمد علي حسن"]
     */
    public static function extractThreeConsecutiveNames(?string $name): array
    {
        $normalized = self::normalizeArabic($name);
        if ($normalized === '') {
            return [];
        }

        $parts = explode(' ', $normalized);
        $count = count($parts);

        if ($count < 3) {
            return [];
        }

        $trigrams = [];
        for ($i = 0; $i <= $count - 3; $i++) {
            $trigrams[] = $parts[$i] . ' ' . $parts[$i + 1] . ' ' . $parts[$i + 2];
        }

        return array_unique($trigrams);
    }

    /**
     * فحص العملاء مقابل القائمة السوداء وتحديد المشتبه فيهم وعمل Duplicate للمطابق
     */
    public static function findSuspectsAndDuplicate(?Collection $clients = null, ?Collection $blacklists = null): array
    {
        $clients = $clients ?? Client::query()->get();
        $blacklists = $blacklists ?? self::query()->get();

        // تجهيز فهارس سريعة للقائمة السوداء
        $nidMap = [];
        $birthDateMap = [];
        $trigramMap = [];

        foreach ($blacklists as $entry) {
            // 1. فهرس الرقم القومي
            $nid = preg_replace('/\D+/', '', (string) $entry->national_id);
            if ($nid !== '') {
                $nidMap[$nid][] = $entry;
            }

            // 2. فهرس تاريخ الميلاد
            $dob = $entry->birth_date?->format('Y-m-d');
            if ($dob) {
                $birthDateMap[$dob][] = $entry;
            }

            // 3. فهرس مقاطع الأسماء الثلاثية المتتالية
            foreach (self::extractThreeConsecutiveNames($entry->full_name) as $trigram) {
                $trigramMap[$trigram][] = $entry;
            }
        }

        $suspects = collect();
        $duplicatedRecords = collect();

        foreach ($clients as $client) {
            $reasons = [];
            $matchedEntries = collect();

            // أ) مطابقة الرقم القومي
            $clientNid = preg_replace('/\D+/', '', (string) $client->national_id);
            if ($clientNid !== '' && isset($nidMap[$clientNid])) {
                $reasons[] = 'تطابق الرقم القومي';
                foreach ($nidMap[$clientNid] as $m) {
                    $matchedEntries->put($m->id, $m);
                }
            }

            // ب) مطابقة 3 أسماء متتالية (أول وتاني وتالت أو أي 3 أسماء خلف بعض)
            $clientTrigrams = self::extractThreeConsecutiveNames($client->name);
            foreach ($clientTrigrams as $trigram) {
                if (isset($trigramMap[$trigram])) {
                    $reasons[] = "تطابق اسم ثلاثي متتالي ({$trigram})";
                    foreach ($trigramMap[$trigram] as $m) {
                        $matchedEntries->put($m->id, $m);
                    }
                }
            }

            // ج) مطابقة تاريخ الميلاد
            $clientDob = $client->birth_date?->format('Y-m-d');
            if ($clientDob && isset($birthDateMap[$clientDob])) {
                $reasons[] = 'تطابق تاريخ الميلاد';
                foreach ($birthDateMap[$clientDob] as $m) {
                    $matchedEntries->put($m->id, $m);
                }
            }

            $reasons = array_values(array_unique($reasons));

            if (!empty($reasons)) {
                // تحديد درجة الاشتباه
                $isHighRisk = in_array('تطابق الرقم القومي', $reasons, true)
                    || count($reasons) >= 2;

                $client->setAttribute('is_suspect', true);
                $client->setAttribute('suspect_level', $isHighRisk ? 'high' : 'medium');
                $client->setAttribute('suspect_reasons', $reasons);
                $client->setAttribute('matched_blacklists', $matchedEntries->values());

                $suspects->push($client);

                // عمل نسخة مكررة (Duplicate) للسجل المشتبه به للعرض أو المعالجة
                $duplicate = $client->replicate();
                $duplicate->id = $client->id;
                $duplicate->setAttribute('is_suspect', true);
                $duplicate->setAttribute('is_duplicate', true);
                $duplicate->setAttribute('suspect_level', $isHighRisk ? 'high' : 'medium');
                $duplicate->setAttribute('suspect_reasons', $reasons);
                $duplicate->setAttribute('matched_blacklists', $matchedEntries->values());

                $duplicatedRecords->push($duplicate);
            } else {
                $client->setAttribute('is_suspect', false);
                $client->setAttribute('suspect_level', 'none');
                $client->setAttribute('suspect_reasons', []);
            }
        }

        return [
            'all_clients'        => $clients->values(),          // كل العملاء مع علامة is_suspect
            'suspect_clients'    => $suspects->values(),         // العملاء المشتبه بهم فقط
            'duplicated_suspects' => $duplicatedRecords->values(), // النسخ المكررة من المشتبه بهم
        ];
    }
}
