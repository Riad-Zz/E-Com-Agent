
import json
import numpy as np
from sentence_transformers import SentenceTransformer
from query_parser import parse_query

# 1. Load the embedding model
MODEL_PATH = "models/all-MiniLM-L6-v2"

embedding_model = SentenceTransformer(
    MODEL_PATH,
    device="cpu"
)

# 2. Load product dataset
with open("datasets/products.json", "r", encoding="utf-8") as file:
    products = json.load(file)

# 3. Convert each product into searchable text
product_texts = []

for product in products:
    text = (
        f"Product: {product['name']}. "
        f"Category: {product['category']}. "
        f"Brand: {product['brand']}. "
        f"Description: {product['description']}. "
        f"Tags: {', '.join(product['tags'])}"
    )

    product_texts.append(text)

# 4. Generate embeddings for products
product_embeddings = embedding_model.encode(
    product_texts,
    convert_to_numpy=True,
    normalize_embeddings=True
)


print("Product embeddings created!")
print("Number of products:", len(product_embeddings))
print("Embedding dimensions:", product_embeddings.shape)


# ---------------------- Section to test configure retrival -----------------------

# 5. Search function
# def search_products(query, top_k=3):

#     query_embedding = embedding_model.encode(
#         query,
#         convert_to_numpy=True,
#         normalize_embeddings=True
#     )

#     # Calculate cosine similarity
#     similarities = np.dot(
#         product_embeddings,
#         query_embedding
#     )

#     # Get indices of the most similar products
#     best_indices = np.argsort(similarities)[::-1][:top_k]

#     results = []

#     for index in best_indices:
#         product = products[index]

#         results.append({
#             "product": product,
#             "similarity": float(similarities[index])
#         })

#     return results


def search_products(
    query,
    top_k=3,
    max_price=None,
    category=None,
    in_stock=False
):
    # 1. Convert customer question into an embedding
    query_embedding = embedding_model.encode(
        query,
        convert_to_numpy=True,
        normalize_embeddings=True
    )

    # 2. Calculate semantic similarity
    similarities = np.dot(
        product_embeddings,
        query_embedding
    )

    # 3. Apply structured filters
    candidate_indices = []

    for index, product in enumerate(products):

        # Maximum price filter
        if max_price is not None and product["price"] > max_price:
            continue

        # Category filter
        if category is not None:
            if product["category"].lower() != category.lower():
                continue

        # Stock availability filter
        if in_stock and product["stock"] <= 0:
            continue

        candidate_indices.append(index)

    # 4. Rank only the products that passed the filters
    candidate_indices.sort(
        key=lambda index: similarities[index],
        reverse=True
    )

    # 5. Return the top results
    results = []

    for index in candidate_indices[:top_k]:
        results.append({
            "product": products[index],
            "similarity": float(similarities[index])
        })

    return results



#------------------- Test Section -----------------------------

# # 6. Test the retriever
# question = "I need a wireless mouse for office work under 1500 taka."

# results = search_products(question)

# print("\nCustomer question:", question)
# print("\nSearch results:")

# for result in results:
#     product = result["product"]

#     print("\nProduct:", product["name"])
#     print("Price:", product["price"], "BDT")
#     print("Stock:", product["stock"])
#     print("Similarity:", round(result["similarity"], 4))



# question = "I need a wireless mouse for office work under 1500 taka."

# results = search_products(
#     query=question,
#     top_k=3,
#     max_price=1500,
#     category="Mouse",
#     in_stock=True
# )

# print("\nCustomer question:", question)
# print("\nFiltered search results:")

# if not results:
#     print("No matching products found.")

# for result in results:
#     product = result["product"]

#     print("\nProduct:", product["name"])
#     print("Price:", product["price"], "BDT")
#     print("Stock:", product["stock"])
#     print("Similarity:", round(result["similarity"], 4))

question = "I need a wireless mouse under 1500 taka that is available."

# Extract search requirements
filters = parse_query(question)

print("\nExtracted filters:", filters)

# Search using extracted requirements
results = search_products(
    query=question,
    top_k=3,
    max_price=filters["max_price"],
    category=filters["category"],
    in_stock=filters["in_stock"] or False
)

print("\nSearch results:")

if not results:
    print("No matching products found.")

for result in results:
    product = result["product"]

    print("\nProduct:", product["name"])
    print("Price:", product["price"], "BDT")
    print("Stock:", product["stock"])
    print("Similarity:", round(result["similarity"], 4))