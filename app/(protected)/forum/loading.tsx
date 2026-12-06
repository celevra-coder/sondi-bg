export default function ForumLoading() {

  return (

    <main
      role="status"
      aria-live="polite"
      className="min-h-screen bg-[#f2f8f8] px-4 py-8"
    >

      <div className="mx-auto max-w-5xl">

        <div className="flex items-center gap-3 rounded-2xl border border-[#d9e7e9] bg-white p-5">

          <span className="h-6 w-6 animate-spin rounded-full border-4 border-[#dceff2] border-t-[#177f98]" />

          <strong className="text-[#14596a]">
            Зареждаме страницата...
          </strong>

        </div>

        <div aria-hidden="true" className="mt-5 grid gap-4">

          {[1, 2, 3].map(item => (

            <div
              key={item}
              className="animate-pulse rounded-2xl border border-[#d9e7e9] bg-white p-6"
            >

              <div className="h-5 w-2/3 rounded bg-[#dceff2]" />

              <div className="mt-4 h-3 w-full rounded bg-[#edf5f6]" />

              <div className="mt-3 h-3 w-4/5 rounded bg-[#edf5f6]" />

            </div>

          ))}

        </div>

      </div>

    </main>

  );
}