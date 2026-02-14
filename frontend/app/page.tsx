export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
        {/* user's username */}
        {/* */}
        {/* TODO: hardcoded for now, authentication done later */}
        {/* */}
        <section>
          <h1>Username</h1>
        </section>

        {/* show user's list of receipts they're a part of  */}
        {/* */}
        {/* TODO: potential pagination + splitting this into (1) receipts they're a leader of and (2) receipts they're members of  */}
        {/* */}
        <section>
        
        </section>

        {/* button to upload new receipt */}
        <section>
          <a href='/create'>Upload new receipt</a>
        </section>
      </main>
    </div>
  );
}
