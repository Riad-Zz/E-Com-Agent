import { notFound } from "next/navigation";
import { catalogRepository } from "@/repositories/catalog-repository";
import { ProductDetailShell } from "@/modules/catalog/product-detail-shell";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await catalogRepository.getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const [reviews, relatedProducts] = await Promise.all([
    catalogRepository.listReviews(product.id),
    catalogRepository.getRelatedProducts(product.id, 4),
  ]);

  return (
    <ProductDetailShell
      product={product}
      reviews={reviews}
      relatedProducts={relatedProducts}
    />
  );
}
