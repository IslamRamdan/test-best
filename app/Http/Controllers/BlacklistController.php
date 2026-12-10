<?php

namespace App\Http\Controllers;

use App\Imports\BlacklistsImport;
use App\Models\Blacklist;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\StreamedResponse;

class BlacklistController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->input('search', ''));

        $blacklists = Blacklist::query()
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('full_name', 'like', "%{$search}%")
                        ->orWhere('national_id', 'like', "%{$search}%")
                        ->orWhere('passport_number', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Blacklists/Index', [
            'blacklists' => $blacklists,
            'filters' => [
                'search' => $search,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'full_name' => ['nullable', 'string', 'max:255'],
            'national_id' => ['nullable', 'string', 'max:20'],
            'passport_number' => ['nullable', 'string', 'max:50'],
            'birth_date' => ['nullable', 'date'],
        ]);

        Blacklist::create([
            'full_name' => $validated['full_name'] ?? null,
            'national_id' => $validated['national_id'] ?? null,
            'passport_number' => $validated['passport_number'] ?? null,
            'birth_date' => $validated['birth_date'] ?? null,
        ]);

        return back()->with('success', 'تمت الإضافة إلى القائمة السوداء بنجاح');
    }

    public function import(Request $request): RedirectResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx,xls,csv', 'max:10240'],
        ], [
            'file.required' => 'يرجى اختيار ملف الإكسيل أولاً',
            'file.mimes' => 'يجب أن يكون الملف بصيغة xlsx أو xls أو csv',
        ]);

        Excel::import(new BlacklistsImport, $request->file('file'));

        return back()->with('success', 'تم استيراد بيانات شيت الإكسيل إلى القائمة السوداء بنجاح');
    }

    public function downloadTemplate(): StreamedResponse
    {
        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="blacklist_template.csv"',
        ];

        return response()->stream(function () {
            $handle = fopen('php://output', 'w');
            // إضافة BOM لدعم اللغة العربية في Excel
            fprintf($handle, chr(0xEF) . chr(0xBB) . chr(0xBF));
            fputcsv($handle, ['full_name', 'national_id', 'passport_number', 'birth_date']);
            fputcsv($handle, ['أحمد محمد علي', '29001011234567', 'A12345678', '1990-01-01']);
            fclose($handle);
        }, 200, $headers);
    }

    public function destroy(Blacklist $blacklist): RedirectResponse
    {
        $blacklist->delete();

        return back()->with('success', 'تم الحذف من القائمة السوداء بنجاح');
    }
}
