
import re

def parse_query(query):

    query = query.lower()

    # 1. Extract maximum price
    max_price = None

    price_match = re.search(
        r"(?:under|below|less than|maximum|max|within)\s*(?:৳|tk\.?\s*)?(\d[\d,]*)",
        query
    )

    if price_match:
        max_price = int(price_match.group(1).replace(",", ""))

    # 2. Extract product category
    categories = [
        "Mouse",
        "Keyboard",
        "Headset",
        "Headphone",
        "Charger",
        "Power Bank",
        "Webcam"
    ]

    category = None

    for item in categories:
        if item.lower() in query:
            category = item
            break

    # 3. Extract availability requirement
    in_stock = None

    availability_keywords = [
        "available",
        "in stock",
        "ready to buy"
    ]

    if any(keyword in query for keyword in availability_keywords):
        in_stock = True

    return {
        "max_price": max_price,
        "category": category,
        "in_stock": in_stock
    }


# # Test the parser
# questions = [
#     "Find a wireless mouse under 1500 taka.",
#     "Show me keyboards.",
#     "I need an available gaming headset below 3000.",
#     "Find a webcam within 2500 taka."
# ]

# for question in questions:
#     print("\nQuestion:", question)
#     print("Extracted:", parse_query(question))
