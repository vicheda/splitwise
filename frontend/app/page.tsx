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
