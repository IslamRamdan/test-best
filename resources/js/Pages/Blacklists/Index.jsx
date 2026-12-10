import React, { useRef, useState } from "react";
import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { Head, router, useForm, usePage } from "@inertiajs/react";
import {
    ShieldAlert,
    Plus,
    Search,
    Trash2,
    UserX,
    CreditCard,
    FileText,
    Calendar,
    X,
    FileSpreadsheet,
    Upload,
    Download,
} from "lucide-react";

export default function Index({ blacklists, filters }) {
    const { flash } = usePage().props;
    const [search, setSearch] = useState(filters?.search ?? "");
    const [showAddForm, setShowAddForm] = useState(true);
    const [showImportBox, setShowImportBox] = useState(false);
    const fileInputRef = useRef(null);

    /*
    |--------------------------------------------------------------------------
    | Single Record Form
    |--------------------------------------------------------------------------
    */
    const { data, setData, post, processing, errors, reset } = useForm({
        full_name: "",
        national_id: "",
        passport_number: "",
        birth_date: "",
    });

    /*
    |--------------------------------------------------------------------------
    | Excel Import Form
    |--------------------------------------------------------------------------
    */
    const {
        data: importData,
        setData: setImportData,
        post: postImport,
        processing: importing,
        errors: importErrors,
        reset: resetImport,
    } = useForm({
        file: null,
    });

    const handleSubmit = (e) => {
        e.preventDefault();

        post("/blacklists", {
            preserveScroll: true,
            onSuccess: () => {
                reset();
            },
        });
    };

    const handleImportSubmit = (e) => {
        e.preventDefault();
        if (!importData.file) return;

        postImport("/blacklists/import", {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                resetImport();
                if (fileInputRef.current) {
                    fileInputRef.current.value = "";
                }
                setShowImportBox(false);
            },
        });
    };

    const handleFileDrop = (e) => {
        e.preventDefault();
        const droppedFile = e.dataTransfer.files?.[0];
        if (droppedFile) {
            setImportData("file", droppedFile);
        }
    };

    const handleSearch = (e) => {
        const value = e.target.value;
        setSearch(value);

        router.get(
            "/blacklists",
            { search: value },
            {
                preserveState: true,
                replace: true,
            },
        );
    };

    const handleDelete = (id) => {
        if (confirm("هل أنت متأكد من حذف هذا السجل من القائمة السوداء؟")) {
            router.delete(`/blacklists/${id}`, {
                preserveScroll: true,
            });
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return "—";
        return new Date(dateString).toLocaleDateString("ar-EG");
    };

    const totalBlacklists = blacklists?.total ?? blacklists?.data?.length ?? 0;

    return (
        <AuthenticatedLayout>
            <Head title="القائمة السوداء" />

            <div dir="rtl" className="min-h-full bg-slate-50/40 text-slate-800">
                <div className="space-y-6">
                    {/* =====================================================
                        Header
                    ====================================================== */}
                    <div className="relative overflow-visible rounded-3xl border border-slate-200 bg-white shadow-sm">
                        <div className="pointer-events-none absolute right-0 top-0 h-64 w-64 rounded-full bg-rose-500/5 blur-3xl" />
                        <div className="pointer-events-none absolute bottom-0 left-0 h-48 w-48 rounded-full bg-teal-500/5 blur-3xl" />

                        <div className="relative p-6 lg:p-7">
                            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                                {/* Title */}
                                <div className="flex items-center gap-4">
                                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-100 bg-rose-50 text-rose-600 shadow-sm">
                                        <ShieldAlert className="h-7 w-7" />
                                    </div>

                                    <div>
                                        <h1 className="text-xl font-black text-slate-900 lg:text-2xl">
                                            القائمة السوداء
                                        </h1>

                                        <p className="mt-1 text-sm text-slate-500">
                                            إدارة ومتابعة الأشخاص المحظورين
                                            والبيانات التعريفية الخاصة بهم
                                        </p>
                                    </div>
                                </div>

                                {/* Buttons */}
                                <div className="flex flex-wrap items-center gap-3">
                                    {/* Import Excel Button */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowImportBox((prev) => !prev);
                                        }}
                                        className={`inline-flex items-center justify-center gap-2.5 rounded-2xl border px-5 py-3.5 text-sm font-bold transition-all ${
                                            showImportBox
                                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                                : "border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50"
                                        }`}
                                    >
                                        <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
                                        استيراد من شيت إكسيل
                                    </button>

                                    {/* Toggle Single Add Form */}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowAddForm((prev) => !prev)
                                        }
                                        className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-teal-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-teal-600/20 transition-all hover:bg-teal-700 active:scale-[0.98]"
                                    >
                                        {showAddForm ? (
                                            <>
                                                <X className="h-5 w-5" />
                                                إخفاء نموذج الإضافة
                                            </>
                                        ) : (
                                            <>
                                                <Plus className="h-5 w-5" />
                                                إضافة سجل جديد
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>

                            {/* Stats */}
                            <div className="mt-6 border-t border-slate-100 pt-5">
                                <div className="inline-flex items-center gap-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50">
                                        <UserX className="h-4 w-4 text-rose-500" />
                                    </div>

                                    <div>
                                        <p className="text-[11px] font-medium text-slate-400">
                                            إجمالي المسجلين بالقائمة
                                        </p>

                                        <p className="text-lg font-black leading-5 text-slate-900">
                                            {totalBlacklists}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* =====================================================
                        Flash
                    ====================================================== */}
                    {flash?.success && (
                        <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-700 shadow-sm">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100">
                                <span className="text-sm font-black">✓</span>
                            </div>

                            <span className="text-sm font-semibold">
                                {flash.success}
                            </span>
                        </div>
                    )}

                    {/* =====================================================
                        Excel Import Card
                    ====================================================== */}
                    {showImportBox && (
                        <form
                            onSubmit={handleImportSubmit}
                            className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm"
                        >
                            <div className="mb-5 flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-100 bg-emerald-50 text-emerald-600">
                                        <FileSpreadsheet className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <h2 className="text-base font-black text-slate-800">
                                            استيراد البيانات من ملف Excel
                                        </h2>
                                        <p className="mt-0.5 text-xs text-slate-400">
                                            الأعمدة المدعومة: full_name,
                                            national_id, passport_number,
                                            birth_date (أو بالعربية) — جميعها
                                            اختيارية
                                        </p>
                                    </div>
                                </div>

                                <a
                                    href="/blacklists/template"
                                    className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 transition-all hover:bg-slate-100"
                                >
                                    <Download className="h-4 w-4 text-teal-600" />
                                    تحميل نموذج شيت جاهز
                                </a>
                            </div>

                            {/* Dropzone */}
                            <div
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={handleFileDrop}
                                onClick={() => fileInputRef.current?.click()}
                                className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 p-8 text-center transition-all hover:border-emerald-400 hover:bg-emerald-50/30"
                            >
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".xlsx,.xls,.csv"
                                    onChange={(e) =>
                                        setImportData(
                                            "file",
                                            e.target.files?.[0] ?? null,
                                        )
                                    }
                                    className="hidden"
                                />

                                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-100 bg-white text-emerald-600 shadow-sm">
                                    <Upload className="h-6 w-6" />
                                </div>

                                {importData.file ? (
                                    <div>
                                        <p className="text-sm font-black text-emerald-700">
                                            {importData.file.name}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-400">
                                            اضغط هنا لتغيير الملف
                                        </p>
                                    </div>
                                ) : (
                                    <div>
                                        <p className="text-sm font-bold text-slate-700">
                                            اسحب ملف الإكسيل هنا أو اضغط لاختيار
                                            الملف
                                        </p>
                                        <p className="mt-1 text-xs text-slate-400">
                                            الصيغ المدعومة: XLSX, XLS, CSV (بحد
                                            أقصى 10 ميجابايت)
                                        </p>
                                    </div>
                                )}
                            </div>

                            {importErrors.file && (
                                <p className="mt-2 text-xs font-semibold text-rose-600">
                                    {importErrors.file}
                                </p>
                            )}

                            <div className="mt-5 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                                <button
                                    type="button"
                                    onClick={() => {
                                        resetImport();
                                        setShowImportBox(false);
                                    }}
                                    className="rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50"
                                >
                                    إلغاء
                                </button>

                                <button
                                    type="submit"
                                    disabled={!importData.file || importing}
                                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition-all hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <FileSpreadsheet className="h-4 w-4" />
                                    {importing
                                        ? "جاري استيراد البيانات..."
                                        : "بدء الاستيراد"}
                                </button>
                            </div>
                        </form>
                    )}

                    {/* =====================================================
                        Add Form Card
                    ====================================================== */}
                    {showAddForm && (
                        <form
                            onSubmit={handleSubmit}
                            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
                        >
                            <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
                                <div>
                                    <h2 className="text-base font-black text-slate-800">
                                        إضافة سجل جديد للقائمة السوداء
                                    </h2>
                                    <p className="mt-0.5 text-xs text-slate-400">
                                        جميع الحقول اختيارية — أدخل البيانات
                                        المتوفرة فقط
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                                {/* الاسم الكامل */}
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold text-slate-600">
                                        الاسم الكامل
                                    </label>
                                    <input
                                        type="text"
                                        value={data.full_name}
                                        onChange={(e) =>
                                            setData("full_name", e.target.value)
                                        }
                                        placeholder="اختياري"
                                        className="w-full rounded-2xl border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-teal-500"
                                    />
                                    {errors.full_name && (
                                        <p className="mt-1 text-xs font-semibold text-rose-600">
                                            {errors.full_name}
                                        </p>
                                    )}
                                </div>

                                {/* الرقم القومي */}
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold text-slate-600">
                                        الرقم القومي
                                    </label>
                                    <input
                                        type="text"
                                        value={data.national_id}
                                        onChange={(e) =>
                                            setData(
                                                "national_id",
                                                e.target.value,
                                            )
                                        }
                                        placeholder="اختياري"
                                        className="w-full rounded-2xl border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-teal-500"
                                    />
                                    {errors.national_id && (
                                        <p className="mt-1 text-xs font-semibold text-rose-600">
                                            {errors.national_id}
                                        </p>
                                    )}
                                </div>

                                {/* رقم الجواز */}
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold text-slate-600">
                                        رقم الجواز
                                    </label>
                                    <input
                                        type="text"
                                        value={data.passport_number}
                                        onChange={(e) =>
                                            setData(
                                                "passport_number",
                                                e.target.value,
                                            )
                                        }
                                        placeholder="اختياري"
                                        className="w-full rounded-2xl border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-teal-500"
                                    />
                                    {errors.passport_number && (
                                        <p className="mt-1 text-xs font-semibold text-rose-600">
                                            {errors.passport_number}
                                        </p>
                                    )}
                                </div>

                                {/* تاريخ الميلاد */}
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold text-slate-600">
                                        تاريخ الميلاد
                                    </label>
                                    <input
                                        type="date"
                                        value={data.birth_date}
                                        onChange={(e) =>
                                            setData(
                                                "birth_date",
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-2xl border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm text-slate-800 focus:border-teal-500 focus:bg-white focus:ring-teal-500"
                                    />
                                    {errors.birth_date && (
                                        <p className="mt-1 text-xs font-semibold text-rose-600">
                                            {errors.birth_date}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-rose-600/20 transition-all hover:bg-rose-700 active:scale-[0.98] disabled:opacity-50"
                                >
                                    <ShieldAlert className="h-4 w-4" />
                                    {processing
                                        ? "جاري الحفظ..."
                                        : "حفظ في القائمة السوداء"}
                                </button>
                            </div>
                        </form>
                    )}

                    {/* =====================================================
                        Search & Table Card
                    ====================================================== */}
                    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                        {/* Search Bar */}
                        <div className="border-b border-slate-100 p-5">
                            <div className="relative max-w-md">
                                <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={handleSearch}
                                    placeholder="بحث بالاسم، الرقم القومي، أو رقم الجواز..."
                                    className="w-full rounded-2xl border-slate-200 bg-slate-50/70 py-2.5 pl-4 pr-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-teal-500"
                                />
                            </div>
                        </div>

                        {/* Table */}
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-100 text-right text-sm">
                                <thead className="bg-slate-50/70 text-xs font-bold text-slate-500">
                                    <tr>
                                        <th className="px-5 py-4">#</th>
                                        <th className="px-5 py-4">
                                            الاسم الكامل
                                        </th>
                                        <th className="px-5 py-4">
                                            الرقم القومي
                                        </th>
                                        <th className="px-5 py-4">
                                            رقم الجواز
                                        </th>
                                        <th className="px-5 py-4">
                                            تاريخ الميلاد
                                        </th>
                                        <th className="px-5 py-4 text-center">
                                            الإجراءات
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-100">
                                    {blacklists?.data?.length > 0 ? (
                                        blacklists.data.map((item, idx) => (
                                            <tr
                                                key={item.id}
                                                className="transition-colors hover:bg-slate-50/80"
                                            >
                                                <td className="px-5 py-4 font-bold text-slate-400">
                                                    {idx + 1}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-100 bg-rose-50 text-rose-600">
                                                            <UserX className="h-4 w-4" />
                                                        </div>
                                                        <span className="font-bold text-slate-800">
                                                            {item.full_name ||
                                                                "بدون اسم"}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td className="px-5 py-4 font-medium text-slate-600">
                                                    {item.national_id ? (
                                                        <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700">
                                                            <CreditCard className="h-3.5 w-3.5 text-slate-400" />
                                                            {item.national_id}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-400">
                                                            —
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="px-5 py-4 font-medium text-slate-600">
                                                    {item.passport_number ? (
                                                        <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700">
                                                            <FileText className="h-3.5 w-3.5 text-slate-400" />
                                                            {
                                                                item.passport_number
                                                            }
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-400">
                                                            —
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="px-5 py-4 text-slate-600">
                                                    {item.birth_date ? (
                                                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                                                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                                            {formatDate(
                                                                item.birth_date,
                                                            )}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-400">
                                                            —
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="px-5 py-4 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleDelete(
                                                                item.id,
                                                            )
                                                        }
                                                        title="حذف من القائمة السوداء"
                                                        className="inline-flex items-center justify-center rounded-xl border border-rose-100 bg-rose-50 p-2 text-rose-600 transition-all hover:bg-rose-600 hover:text-white"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td
                                                colSpan="6"
                                                className="py-12 text-center"
                                            >
                                                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50">
                                                    <ShieldAlert className="h-6 w-6 text-slate-300" />
                                                </div>
                                                <p className="text-sm font-bold text-slate-600">
                                                    لا توجد سجلات في القائمة
                                                    السوداء
                                                </p>
                                                <p className="mt-1 text-xs text-slate-400">
                                                    لم يتم إضافة أي بيانات أو لا
                                                    توجد نتائج مطابقة للبحث
                                                </p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {blacklists?.links?.length > 3 && (
                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                                <div className="flex flex-wrap gap-1.5">
                                    {blacklists.links.map((link, index) => (
                                        <button
                                            key={index}
                                            type="button"
                                            disabled={!link.url}
                                            onClick={() =>
                                                link.url &&
                                                router.get(
                                                    link.url,
                                                    {},
                                                    { preserveState: true },
                                                )
                                            }
                                            dangerouslySetInnerHTML={{
                                                __html: link.label,
                                            }}
                                            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                                                link.active
                                                    ? "bg-teal-600 text-white shadow-sm"
                                                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                                            }`}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
