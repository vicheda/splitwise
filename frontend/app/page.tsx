"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LoginForm } from "@/components/organisms/LoginForm";
import { ReceiptList } from "@/components/organisms/receipt-list";
import { Button } from "@/components/atoms/button";

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<{ id: string; username: string } | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (!storedUser) {
      router.push("/receipt/login");
      return;
    }

    setUser(JSON.parse(storedUser));
  }, [router]);

  if (!user) {
    return <p>Loading user...</p>;
  }
  
  const handleReceiptClick = (receiptId: string) => {
    router.push(`/receipt/${receiptId}`);
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">My Receipts</h1>
      <ReceiptList userId={user.id} onReceiptClick={handleReceiptClick} />
      <Button onClick={() => router.push('/receipt/create')}> Create New Receipt</Button>
    </div>
  );
}

// export default function Home() {
//   return (
//     <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
//       <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
//         {/* user's username */}
//         {/* */}
//         {/* TODO: hardcoded for now, authentication done later */}
//         {/* */}
//         <section>
//           <h1>Username</h1>
//         </section>

//         {/* show user's list of receipts they're a part of  */}
//         {/* */}
//         {/* TODO: potential pagination + splitting this into (1) receipts they're a leader of and (2) receipts they're members of  */}
//         {/* */}
//         <section>
        
//         </section>

//         {/* button to upload new receipt */}
//         <section>
//           <a href='/create'>Upload new receipt</a>
//         </section>
//       </main>
//     </div>
//   );
// }
