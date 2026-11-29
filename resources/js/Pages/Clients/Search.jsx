import React, { useState, useEffect, useRef } from "react";
import { Head, Link, router } from "@inertiajs/react";
import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import {
    Search as SearchIcon,
    X,
    User,
    Phone,
    MapPin,
    CreditCard,
    BookOpen,
    CheckCircle2,
    Loader2,
    ChevronLeft,
    ChevronDown,
    Send,
    UserSearch,
    Copy,
    Check,
    ArrowRight,
    AlertCircle,
    ClipboardList,
    CalendarDays,
    Edit3,
    Clock,
    XCircle,
} from "lucide-react";

/* مكان الملف: resources/js/Pages/Clients/Search.jsx */

const toLatinDigits = (s) =>
    s.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));

/*
| بنجرب route() الأول، ولو Ziggy مش عارف الروت الجديد (ملف ziggy قديم / route cache)
| بنستخدم الرابط المباشر بدل ما الصفحة تبوظ ويبان إن البحث مش شغال.
*/
const safeRoute = (name, params, fallback) => {
    try {
        return route(name, params);
    } catch (e) {
        return fallback;
    }
};

const formatDate = (date) => {
    if (!date) return "";
    const [y, m, d] = String(date).split("T")[0].split("-");
    return y && m && d ? `${d}-${m}-${y}` : date;
};

const evalStyle = (ev) => {
    switch (ev) {
        case "مقبول":
            return {
                cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
                Icon: CheckCircle2,
            };
        case "احتياطي":
            return {
                cls: "bg-amber-50 text-amber-700 border-amber-200",
                Icon: AlertCircle,
            };
        case "راسب":
            return {
                cls: "bg-red-50 text-red-700 border-red-200",
                Icon: XCircle,
            };
        default:
            return {
                cls: "bg-gray-50 text-gray-500 border-gray-200",
                Icon: Clock,
            };
    }
};

const Highlight = ({ text, query }) => {
    const value = String(text ?? "");
    const words = toLatinDigits(query || "")
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

    if (!words.length) return <>{value}</>;

    const parts = value.split(new RegExp(`(${words.join("|")})`, "gi"));
    return (
        <>
            {parts.map((part, i) =>
                words.some((w) => new RegExp(`^${w}$`, "i").test(part)) ? (
                    <mark
                        key={i}
                        className="rounded-md bg-amber-100 px-1 py-0.5 text-brand-teal"
                    >
                        {part}
                    </mark>
                ) : (
                    <React.Fragment key={i}>{part}</React.Fragment>
                ),
            )}
        </>
    );
};

export default function Search({ auth, clients, filters = {} }) {
    const [query, setQuery] = useState(filters.search || "");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [copiedId, setCopiedId] = useState(null);
    const [openTests, setOpenTests] = useState({}); // { [clientId]: true }
    const toggleTests = (id) => setOpenTests((p) => ({ ...p, [id]: !p[id] }));
    const lastSent = useRef((filters.search || "").trim());

    const timer = useRef(null);

    const runSearch = (value) => {
        const term = toLatinDigits(value.trim());
        if (term === lastSent.current) return;
        lastSent.current = term;
        setError("");

        router.get(
            safeRoute("clients.search", {}, "/clients/search"),
            term ? { search: term } : {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                onStart: () => setLoading(true),
                onFinish: () => setLoading(false),
                onError: () => {
                    lastSent.current = null; // يسمح بإعادة المحاولة
                    setError("حدث خطأ أثناء البحث، حاول مرة أخرى.");
                },
            },
        );
    };

    // بحث مباشر مع كل حرف بيتكتب (بعد 250ms من آخر حرف)
    useEffect(() => {
        clearTimeout(timer.current);
        timer.current = setTimeout(() => runSearch(query), 250);
        return () => clearTimeout(timer.current);
    }, [query]);

    // Enter → ينفذ فورًا (من غير انتظار)
    const handleSubmit = (e) => {
        e.preventDefault();
        clearTimeout(timer.current);
        runSearch(query);
    };

    const handleCopyNationalId = (e, id, nationalId) => {
        e.preventDefault();
        e.stopPropagation();
        if (!nationalId) return;
        navigator.clipboard?.writeText(nationalId);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 1800);
    };

    const activeSearch = (filters.search || "").trim();
    const hasQuery = activeSearch !== "";
    const results = clients?.data || [];

    const photoOf = (c) =>
        c.personal_photo_url ||
        (c.personal_photo ? `/storage/${c.personal_photo}` : null);

    return (
        <AuthenticatedLayout user={auth?.user}>
            <Head title="بحث عن عميل" />

            <div
                dir="rtl"
                className="min-h-screen bg-gray-50 px-3 py-4 sm:px-5 lg:px-8"
            >
                <div className="mx-auto max-w-7xl">
                    {/* Header */}
                    <div className="sticky top-0 z-20 mb-5 rounded-2xl border border-gray-100 bg-white/95 p-4 shadow-sm backdrop-blur">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-3">
                                <Link
                                    href={safeRoute(
                                        "clients.index",
                                        {},
                                        "/clients",
                                    )}
                                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 transition hover:border-brand-teal hover:text-brand-teal"
                                    title="العودة للعملاء"
                                >
                                    <ArrowRight size={20} />
                                </Link>
                                <div>
                                    <h1 className="text-lg font-extrabold text-gray-900 sm:text-xl">
                                        بحث عن عميل
                                    </h1>
                                    <p className="mt-0.5 text-xs text-gray-500">
                                        البحث السريع بالاسم أو الرقم القومي
                                    </p>
                                </div>
                            </div>

                            {hasQuery && (
                                <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-brand-teal-light px-3.5 py-1.5 text-xs font-bold text-brand-teal sm:self-auto">
                                    <span className="h-2 w-2 rounded-full bg-brand-teal" />
                                    {clients?.total || 0} نتيجة مطابقة
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Search Hero */}
                    <div className="relative mb-5 overflow-hidden rounded-3xl bg-gradient-to-l from-brand-teal to-teal-800 p-6 shadow-sm sm:p-8">
                        <div className="pointer-events-none absolute inset-0 opacity-10">
                            <div className="h-full w-full bg-[radial-gradient(circle_at_top_right,white_0,transparent_50%)]" />
                        </div>

                        <div className="relative mx-auto max-w-3xl">
                            <div className="mb-5 flex items-center gap-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white backdrop-blur-sm">
                                    <UserSearch size={22} />
                                </div>
                                <div>
                                    <h2 className="text-base font-extrabold text-white sm:text-lg">
                                        ابحث في قاعدة بيانات العملاء
                                    </h2>
                                    <p className="text-xs text-teal-50">
                                        النتائج بتظهر مباشرة وانت بتكتب
                                    </p>
                                </div>
                            </div>

                            <form onSubmit={handleSubmit}>
                                <div className="flex flex-col gap-2.5 sm:flex-row">
                                    <div className="relative flex-1">
                                        <SearchIcon
                                            size={20}
                                            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                                        />
                                        <input
                                            type="text"
                                            autoFocus
                                            value={query}
                                            onChange={(e) =>
                                                setQuery(e.target.value)
                                            }
                                            autoComplete="off"
                                            placeholder="اكتب اسم العميل أو الرقم القومي..."
                                            className="h-14 w-full rounded-2xl border-0 bg-white pr-12 pl-12 text-sm font-bold text-gray-800 shadow-md placeholder:font-medium placeholder:text-gray-400 focus:ring-4 focus:ring-white/25 sm:text-base"
                                        />
                                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2">
                                            {loading ? (
                                                <Loader2
                                                    size={19}
                                                    className="animate-spin text-brand-teal"
                                                />
                                            ) : (
                                                query && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setQuery("");
                                                            clearTimeout(
                                                                timer.current,
                                                            );
                                                            runSearch("");
                                                        }}
                                                        title="مسح البحث"
                                                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-100 text-gray-500 transition hover:bg-gray-200 hover:text-gray-700"
                                                    >
                                                        <X size={15} />
                                                    </button>
                                                )
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </form>

                            {error && (
                                <p className="mt-3 inline-flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                                    <AlertCircle size={15} />
                                    {error}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Results */}
                    <div
                        className={`transition-opacity duration-200 ${loading ? "opacity-55" : "opacity-100"}`}
                    >
                        {results.length > 0 && (
                            <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[1150px] text-right">
                                        <thead className="border-b border-gray-100 bg-gray-50">
                                            <tr>
                                                <th className="px-5 py-4 text-xs font-black text-gray-500">
                                                    العميل
                                                </th>
                                                <th className="px-5 py-4 text-xs font-black text-gray-500">
                                                    الرقم القومي
                                                </th>
                                                <th className="px-5 py-4 text-xs font-black text-gray-500">
                                                    الهاتف
                                                </th>
                                                <th className="px-5 py-4 text-xs font-black text-gray-500">
                                                    المحافظة
                                                </th>
                                                <th className="px-5 py-4 text-xs font-black text-gray-500">
                                                    الجواز
                                                </th>
                                                <th className="px-5 py-4 text-xs font-black text-gray-500">
                                                    سيستم العمليات
                                                </th>
                                                <th className="px-5 py-4 text-xs font-black text-gray-500">
                                                    الاختبارات
                                                </th>
                                                <th className="px-5 py-4 text-center text-xs font-black text-gray-500"></th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-gray-100">
                                            {results.map((client) => {
                                                const photo = photoOf(client);
                                                const tests =
                                                    client.tests || [];
                                                const isCopied =
                                                    copiedId === client.id;

                                                return (
                                                    <tr
                                                        key={client.id}
                                                        className="align-top transition hover:bg-gray-50"
                                                    >
                                                        {/* العميل */}
                                                        <td className="px-5 py-4">
                                                            <div className="flex items-center gap-3">
                                                                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl bg-gray-100">
                                                                    {photo ? (
                                                                        <img
                                                                            src={
                                                                                photo
                                                                            }
                                                                            alt={
                                                                                client.name
                                                                            }
                                                                            className="h-full w-full object-cover"
                                                                        />
                                                                    ) : (
                                                                        <div className="flex h-full w-full items-center justify-center text-gray-400">
                                                                            <User
                                                                                size={
                                                                                    22
                                                                                }
                                                                            />
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <Link
                                                                        href={safeRoute(
                                                                            "clients.edit",
                                                                            client.id,
                                                                            `/clients/${client.id}/edit`,
                                                                        )}
                                                                        className="block truncate text-sm font-extrabold text-gray-900 transition hover:text-brand-teal hover:underline"
                                                                    >
                                                                        <Highlight
                                                                            text={
                                                                                client.name
                                                                            }
                                                                            query={
                                                                                activeSearch
                                                                            }
                                                                        />
                                                                    </Link>
                                                                    <span className="mt-0.5 block text-[11px] font-semibold text-gray-400">
                                                                        عميل #
                                                                        {
                                                                            client.id
                                                                        }
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </td>

                                                        {/* الرقم القومي */}
                                                        <td className="px-5 py-4">
                                                            <div className="flex items-center gap-2">
                                                                <span
                                                                    dir="ltr"
                                                                    className="text-sm font-bold tracking-wider text-gray-800"
                                                                >
                                                                    <Highlight
                                                                        text={
                                                                            client.national_id ||
                                                                            "-"
                                                                        }
                                                                        query={
                                                                            activeSearch
                                                                        }
                                                                    />
                                                                </span>
                                                                {client.national_id && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={(
                                                                            e,
                                                                        ) =>
                                                                            handleCopyNationalId(
                                                                                e,
                                                                                client.id,
                                                                                client.national_id,
                                                                            )
                                                                        }
                                                                        title="نسخ الرقم القومي"
                                                                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 transition hover:border-brand-teal hover:text-brand-teal"
                                                                    >
                                                                        {isCopied ? (
                                                                            <Check
                                                                                size={
                                                                                    14
                                                                                }
                                                                                className="text-green-600"
                                                                            />
                                                                        ) : (
                                                                            <Copy
                                                                                size={
                                                                                    13
                                                                                }
                                                                            />
                                                                        )}
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </td>

                                                        {/* الهاتف */}
                                                        <td className="px-5 py-4">
                                                            <span
                                                                dir="ltr"
                                                                className="inline-block text-sm font-bold text-gray-700"
                                                            >
                                                                {client.phone ||
                                                                    "-"}
                                                            </span>
                                                        </td>

                                                        {/* المحافظة */}
                                                        <td className="px-5 py-4">
                                                            <span className="text-sm font-semibold text-gray-600">
                                                                {client.governorate ||
                                                                    "-"}
                                                            </span>
                                                        </td>

                                                        {/* الجواز */}
                                                        <td className="px-5 py-4">
                                                            {client.passport_received ? (
                                                                <div className="inline-flex flex-col gap-1">
                                                                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-700">
                                                                        <BookOpen
                                                                            size={
                                                                                14
                                                                            }
                                                                        />
                                                                        تم
                                                                        التسليم
                                                                    </span>
                                                                    {client.passport_received_at && (
                                                                        <span className="px-1 text-[11px] font-semibold text-gray-400">
                                                                            {formatDate(
                                                                                client.passport_received_at,
                                                                            )}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-black text-red-600">
                                                                    <XCircle
                                                                        size={
                                                                            14
                                                                        }
                                                                    />
                                                                    لم يُسلّم
                                                                </span>
                                                            )}
                                                        </td>

                                                        {/* سيستم العمليات */}
                                                        <td className="px-5 py-4">
                                                            {client.status ===
                                                                true ||
                                                            client.status ===
                                                                1 ||
                                                            client.status ===
                                                                "1" ? (
                                                                <span className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-black text-blue-700">
                                                                    <Send
                                                                        size={
                                                                            14
                                                                        }
                                                                    />
                                                                    تم التحويل
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-black text-gray-500">
                                                                    <Clock
                                                                        size={
                                                                            14
                                                                        }
                                                                    />
                                                                    لم يُحوَّل
                                                                </span>
                                                            )}
                                                        </td>

                                                        {/* الاختبارات */}
                                                        <td className="px-5 py-4">
                                                            {tests.length >
                                                            0 ? (
                                                                <div>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            toggleTests(
                                                                                client.id,
                                                                            )
                                                                        }
                                                                        aria-expanded={
                                                                            !!openTests[
                                                                                client
                                                                                    .id
                                                                            ]
                                                                        }
                                                                        className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                                                                            openTests[
                                                                                client
                                                                                    .id
                                                                            ]
                                                                                ? "border-brand-teal bg-brand-teal-light text-brand-teal"
                                                                                : "border-gray-200 bg-white text-gray-700 hover:border-brand-teal hover:text-brand-teal"
                                                                        }`}
                                                                    >
                                                                        <ClipboardList
                                                                            size={
                                                                                14
                                                                            }
                                                                        />
                                                                        الاختبارات
                                                                        (
                                                                        {
                                                                            tests.length
                                                                        }
                                                                        )
                                                                        <ChevronDown
                                                                            size={
                                                                                14
                                                                            }
                                                                            className={`transition-transform ${openTests[client.id] ? "rotate-180" : ""}`}
                                                                        />
                                                                    </button>

                                                                    {openTests[
                                                                        client
                                                                            .id
                                                                    ] && (
                                                                        <div className="mt-2 flex flex-col gap-2">
                                                                            {tests.map(
                                                                                (
                                                                                    t,
                                                                                ) => {
                                                                                    const ev =
                                                                                        t
                                                                                            .pivot
                                                                                            ?.evaluation;
                                                                                    const {
                                                                                        cls,
                                                                                        Icon,
                                                                                    } =
                                                                                        evalStyle(
                                                                                            ev,
                                                                                        );
                                                                                    return (
                                                                                        <Link
                                                                                            key={
                                                                                                t.id
                                                                                            }
                                                                                            href={safeRoute(
                                                                                                "tests.clients",
                                                                                                t.id,
                                                                                                `/tests/${t.id}/clients`,
                                                                                            )}
                                                                                            title="فتح الاختبار"
                                                                                            className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50 px-3 py-2 transition hover:border-teal-200 hover:bg-brand-teal-light/40"
                                                                                        >
                                                                                            <div className="flex min-w-0 items-center gap-2">
                                                                                                <span className="truncate text-xs font-extrabold text-gray-800">
                                                                                                    {
                                                                                                        t.name
                                                                                                    }
                                                                                                </span>
                                                                                                {t.test_date && (
                                                                                                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-gray-400">
                                                                                                        <CalendarDays
                                                                                                            size={
                                                                                                                12
                                                                                                            }
                                                                                                        />
                                                                                                        {formatDate(
                                                                                                            t.test_date,
                                                                                                        )}
                                                                                                    </span>
                                                                                                )}
                                                                                                {t
                                                                                                    .pivot
                                                                                                    ?.code && (
                                                                                                    <span className="shrink-0 rounded-md bg-white px-1.5 py-0.5 text-[10px] font-black text-brand-teal ring-1 ring-gray-200">
                                                                                                        كود{" "}
                                                                                                        {
                                                                                                            t
                                                                                                                .pivot
                                                                                                                .code
                                                                                                        }
                                                                                                    </span>
                                                                                                )}
                                                                                            </div>
                                                                                            <span
                                                                                                className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-black ${cls}`}
                                                                                            >
                                                                                                <Icon
                                                                                                    size={
                                                                                                        12
                                                                                                    }
                                                                                                />
                                                                                                {ev ||
                                                                                                    "لم يتم التقييم"}
                                                                                            </span>
                                                                                        </Link>
                                                                                    );
                                                                                },
                                                                            )}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            ) : (
                                                                <span className="text-xs font-semibold text-gray-400">
                                                                    غير مسجل في
                                                                    أي اختبار
                                                                </span>
                                                            )}
                                                        </td>

                                                        {/* تعديل */}
                                                        <td className="px-5 py-4 text-center">
                                                            <Link
                                                                href={safeRoute(
                                                                    "clients.edit",
                                                                    client.id,
                                                                    `/clients/${client.id}/edit`,
                                                                )}
                                                                title="تعديل العميل"
                                                                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-600 transition hover:bg-brand-teal-light hover:text-brand-teal"
                                                            >
                                                                <Edit3
                                                                    size={16}
                                                                />
                                                            </Link>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {results.length === 0 && (
                            <div className="flex flex-col items-center rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">
                                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-teal-light text-brand-teal">
                                    {hasQuery ? (
                                        <UserSearch size={32} />
                                    ) : (
                                        <SearchIcon size={32} />
                                    )}
                                </div>
                                <h3 className="text-lg font-extrabold text-gray-900">
                                    {hasQuery
                                        ? "لا توجد نتائج مطابقة"
                                        : "ابدأ بكتابة الاسم أو الرقم القومي"}
                                </h3>
                                <p className="mt-1.5 max-w-md text-xs leading-6 text-gray-500 sm:text-sm">
                                    {hasQuery
                                        ? "تأكد من كتابة الاسم أو الرقم القومي بشكل صحيح، أو جرّب البحث بجزء أقصر منه."
                                        : "ستظهر نتائج العملاء المطابقة هنا تلقائيًا أثناء الكتابة، ويمكنك كتابة جزء من الاسم أو الرقم القومي."}
                                </p>
                            </div>
                        )}

                        {clients?.links && clients.links.length > 3 && (
                            <div className="mt-6 flex flex-wrap justify-center gap-2">
                                {clients.links.map((link, i) => (
                                    <Link
                                        key={i}
                                        href={link.url || "#"}
                                        preserveScroll
                                        className={`rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
                                            link.active
                                                ? "bg-brand-teal text-white shadow-sm"
                                                : "border border-gray-200 bg-white text-gray-700 hover:border-brand-teal hover:text-brand-teal"
                                        } ${!link.url ? "pointer-events-none opacity-40" : ""}`}
                                        dangerouslySetInnerHTML={{
                                            __html: link.label,
                                        }}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
