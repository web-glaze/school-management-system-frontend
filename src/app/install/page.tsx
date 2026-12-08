import Link from "next/link";

export default async function InstallPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const params = await searchParams;

  const returnTo =
    params.returnTo?.startsWith("/") && !params.returnTo.startsWith("//")
      ? params.returnTo
      : "/";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white px-7 py-10 text-center shadow-sm">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-50">
          <svg
            viewBox="0 0 24 24"
            className="h-12 w-12 text-green-600"
            fill="currentColor"
            aria-label="Android logo"
          >
            <path d="M6.1 6.1 4.7 3.7a.5.5 0 0 1 .87-.5L7 5.7a9 9 0 0 1 10 0l1.43-2.5a.5.5 0 1 1 .87.5L17.9 6.1A8 8 0 0 1 21 12H3a8 8 0 0 1 3.1-5.9ZM7 9a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm10 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2ZM3 13h18v5a2 2 0 0 1-2 2h-1v2a1 1 0 0 1-2 0v-2H8v2a1 1 0 0 1-2 0v-2H5a2 2 0 0 1-2-2v-5Z" />
          </svg>
        </div>

        <p className="mt-5 text-xs font-semibold tracking-[0.2em] text-slate-500">
          ECOLE ERP
        </p>

        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          Get the App
        </h1>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          Install ECOLE ERP on your Android device for easy access.
        </p>

        <a
          href="/downloads/ecole-erp.apk"
          download="ECOLE-ERP.apk"
          className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-4 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v3h14v-3" />
          </svg>
          Download APK
        </a>

        <p className="mt-3 text-xs text-slate-400">
          Android · APK installer
        </p>

        <Link
          href={returnTo}
          className="mt-8 inline-block text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          ← Back to ERP
        </Link>
      </div>
    </main>
  );
}