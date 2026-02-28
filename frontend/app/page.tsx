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
    const storedUser = sessionStorage.getItem("user");

    if (!storedUser) {
      router.push("/login");
      return;
    }

    setUser(JSON.parse(storedUser));
  }, [router]);

  // --- Logout Logic ---
  const handleLogout = () => {
    sessionStorage.removeItem("user");
    router.push("/login");           
  };

  if (!user) {
    return <p>Loading user...</p>;
  }
  
  const handleReceiptClick = (receiptId: string) => {
    router.push(`/receipt/${receiptId}`);
  };

  return (
      <div className="container mx-auto p-4">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">My Receipts</h1>
          
          <Button 
            variant="danger" 
            onClick={handleLogout}
          >
            Logout
          </Button>
        </div>

        <ReceiptList userId={user.id} onReceiptClick={handleReceiptClick} />
        
        <div className="mt-6">
          <Button onClick={() => router.push('/receipt/create')}>
            Create New Receipt
          </Button>
        </div>
      </div> 
      );
}
