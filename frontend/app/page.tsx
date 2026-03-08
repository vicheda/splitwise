"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ReceiptList } from "@/components/organisms/receipt-list";
import { Sidebar } from "@/components/organisms/sidebar";

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<{ id: string; username: string } | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (!storedUser) {
      router.push("/login");
      return;
    }

    setUser(JSON.parse(storedUser));
  }, [router]);

  // --- Logout Logic ---
  const handleLogout = () => {
    localStorage.removeItem("user");
    router.push("/login");           
  };

  if (!user) {
    return <p>Loading user...</p>;
  }
  
  const handleReceiptClick = (receiptId: string) => {
    router.push(`/receipt/${receiptId}`);
  };

  return (
      <div className="main-layout">
        <Sidebar onLogout={handleLogout} username={user.username}/>
        <main className="main-content">
        <div className="container mx-auto p-4">          
          <ReceiptList userId={user.id} onReceiptClick={handleReceiptClick} />
        </div>
      </main>
    </div>
    );
}
