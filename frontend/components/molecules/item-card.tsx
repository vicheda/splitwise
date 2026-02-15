import { Item } from "@/types/Item";

interface ItemCardProps {
    item: Item;
}

export function ItemCard({ item }: ItemCardProps) {
  return (
    <div className="item-card">
        <div className ="item-details">
            <h4 className="item-name">{item.name}</h4>
            <p className="item-price">${item.price}</p>
        </div>
    </div>
  );
}