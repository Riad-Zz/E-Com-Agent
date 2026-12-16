import { WishlistView } from "@/modules/wishlist/wishlist-view";

export default function WishlistPage() {
  return (
    <section className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6 lg:py-14">
      <WishlistView columns={4} showHeading />
    </section>
  );
}
