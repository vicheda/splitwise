"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@apollo/client/react";
import { ADD_USER_TO_RECEIPT } from "@/graphql/mutations/receipt";
import { Button } from "@/components/atoms/button";

type ReceiptFormProps = {
  receiptId: string;
};

export default function JoinReceiptForm({ receiptId }: ReceiptFormProps) {
    return (
        <div></div>
    );
}