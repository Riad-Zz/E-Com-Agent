import asyncio
import json
from pathlib import Path
import shutil
import tempfile
import unittest
from unittest.mock import patch
from urllib.parse import urlencode

from apps.api.main import app
from apps.api.schemas import ProductCreateSchema, ProductUpdateSchema
from apps.api.services import product_service


def asgi_request(
    method: str,
    path: str,
    params: dict[str, object] | None = None,
    body: dict[str, object] | None = None,
    headers: dict[str, str] | None = None,
) -> tuple[int, dict]:
    """Execute an HTTP request directly against the FastAPI ASGI app."""
    query_bytes = urlencode(params, doseq=True).encode("utf-8") if params else b""
    raw_body = json.dumps(body).encode("utf-8") if body is not None else b""

    asgi_headers: list[tuple[bytes, bytes]] = [(b"host", b"testserver")]
    if body is not None:
        asgi_headers.append((b"content-type", b"application/json"))
    if headers:
        for k, v in headers.items():
            asgi_headers.append((k.lower().encode("utf-8"), v.encode("utf-8")))

    scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": method.upper(),
        "scheme": "http",
        "path": path,
        "raw_path": path.encode("utf-8"),
        "query_string": query_bytes,
        "headers": asgi_headers,
        "client": ("127.0.0.1", 12345),
        "server": ("testserver", 80),
    }

    messages: list[dict] = []
    sent_body = False

    async def receive() -> dict:
        nonlocal sent_body
        if not sent_body:
            sent_body = True
            return {"type": "http.request", "body": raw_body, "more_body": False}
        return {"type": "http.request", "body": b"", "more_body": False}

    async def send(message: dict) -> None:
        messages.append(message)

    asyncio.run(app(scope, receive, send))

    start_msg = next(m for m in messages if m["type"] == "http.response.start")
    response_body = b"".join(
        m.get("body", b"") for m in messages if m["type"] == "http.response.body"
    )
    return start_msg["status"], json.loads(response_body.decode("utf-8"))


class TestStorefrontProductService(unittest.TestCase):
    def test_get_all_migrated_products_and_categories(self) -> None:
        products = product_service.get_all_products()
        self.assertEqual(len(products), 32)
        self.assertEqual(products[0]["id"], "prod-01")
        self.assertIn("en", products[0]["name"])
        self.assertIn("ar", products[0]["name"])

        categories = product_service.get_all_categories()
        self.assertEqual(len(categories), 11)

    def test_get_product_by_id_and_slug(self) -> None:
        by_id = product_service.get_product_by_id_or_slug("prod-20")
        self.assertIsNotNone(by_id)
        assert by_id is not None
        self.assertEqual(by_id["brand"], "Apple")

        by_slug = product_service.get_product_by_id_or_slug(by_id["slug"])
        self.assertIsNotNone(by_slug)
        assert by_slug is not None
        self.assertEqual(by_slug["id"], "prod-20")

        self.assertIsNone(product_service.get_product_by_id_or_slug("prod-999"))

    def test_search_filter_sort_and_limit(self) -> None:
        moana = product_service.search_products(query="Moana", category="kids")
        self.assertEqual([p["id"] for p in moana], ["prod-07"])

        electronics = product_service.search_products(
            category="electronics-gadgets",
            max_price=300,
            in_stock=True,
            sort_by="price_asc",
            limit=3,
        )
        self.assertEqual(len(electronics), 3)
        prices = [p["price"] for p in electronics]
        self.assertEqual(prices, sorted(prices))
        self.assertTrue(all(p["price"] <= 300 for p in electronics))

        blue_m = product_service.search_products(
            category="men", color="Blue", size="M", in_stock=True
        )
        self.assertGreaterEqual(len(blue_m), 2)

    def test_atomic_create_update_and_delete_in_temp_store(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            prod_file = tmp_dir / "products.json"
            cat_file = tmp_dir / "categories.json"
            shutil.copy2(product_service.PRODUCTS_DATA_PATH, prod_file)
            shutil.copy2(product_service.CATEGORIES_DATA_PATH, cat_file)

            created = product_service.create_product(
                ProductCreateSchema(
                    brand="UNeed Test",
                    name={"ar": "منتج تجريبي", "en": "Test Wireless Speaker"},
                    description={"ar": "وصف تجريبي", "en": "Test speaker description"},
                    categoryId="electronics-gadgets",
                    price=150,
                    images=["products/UNeed - Studio ANC Headphones.png"],
                    tags=["audio", "test"],
                    variants=[
                        {
                            "color": "Black",
                            "colorName": {"ar": "أسود", "en": "Black"},
                            "colorHex": "#131118",
                            "size": "Regular",
                            "stock": 5,
                        }
                    ],
                ),
                data_path=prod_file,
                categories_path=cat_file,
            )
            self.assertEqual(created["id"], "prod-33")
            self.assertEqual(created["categoryId"], "electronics-gadgets")

            variant_id = created["variants"][0]["id"]
            updated = product_service.update_product(
                "prod-33",
                ProductUpdateSchema(price=175, variantStock={variant_id: 12}),
                data_path=prod_file,
                categories_path=cat_file,
            )
            self.assertIsNotNone(updated)
            assert updated is not None
            self.assertEqual(updated["price"], 175)
            self.assertEqual(updated["variants"][0]["stock"], 12)

            reloaded = product_service.get_product_by_id("prod-33", data_path=prod_file)
            assert reloaded is not None
            self.assertEqual(reloaded["price"], 175)

            deleted = product_service.delete_product("prod-33", data_path=prod_file)
            self.assertTrue(deleted)
            self.assertIsNone(product_service.get_product_by_id("prod-33", data_path=prod_file))


class TestStorefrontApiRoutes(unittest.TestCase):
    def test_health_and_categories_and_store_config(self) -> None:
        status_code, health = asgi_request("GET", "/health")
        self.assertEqual(status_code, 200)
        self.assertEqual(health["status"], "ok")

        status_code, cats = asgi_request("GET", "/api/categories")
        self.assertEqual(status_code, 200)
        self.assertEqual(cats["total"], 11)

        status_code, cfg = asgi_request("GET", "/api/store-config")
        self.assertEqual(status_code, 200)
        self.assertEqual(cfg["currency"], "SAR")

    def test_list_get_and_filter_products_via_http(self) -> None:
        status_code, all_data = asgi_request("GET", "/api/products")
        self.assertEqual(status_code, 200)
        self.assertEqual(all_data["total"], 32)
        self.assertEqual(len(all_data["items"]), 32)

        status_code, paged = asgi_request(
            "GET",
            "/api/products",
            params={
                "category": "electronics-gadgets",
                "max_price": 350,
                "in_stock": "true",
                "sort_by": "price_asc",
                "limit": 2,
                "offset": 0,
            },
        )
        self.assertEqual(status_code, 200)
        self.assertEqual(len(paged["items"]), 2)
        self.assertGreaterEqual(paged["total"], 2)
        self.assertLessEqual(paged["items"][0]["price"], paged["items"][1]["price"])

        status_code, by_id = asgi_request("GET", "/api/products/prod-18")
        self.assertEqual(status_code, 200)
        self.assertEqual(by_id["brand"], "SoundCore")

        status_code, by_slug = asgi_request("GET", f"/api/products/{by_id['slug']}")
        self.assertEqual(status_code, 200)
        self.assertEqual(by_slug["id"], "prod-18")

        status_code, missing = asgi_request("GET", "/api/products/nonexistent-item")
        self.assertEqual(status_code, 404)
        self.assertEqual(missing["detail"], "Product not found.")

    def test_admin_mutation_protection_and_crud(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            prod_file = tmp_dir / "products.json"
            cat_file = tmp_dir / "categories.json"
            shutil.copy2(product_service.PRODUCTS_DATA_PATH, prod_file)
            shutil.copy2(product_service.CATEGORIES_DATA_PATH, cat_file)

            with (
                patch.object(product_service, "PRODUCTS_DATA_PATH", prod_file),
                patch.object(product_service, "CATEGORIES_DATA_PATH", cat_file),
            ):
                # Without X-Admin-Key -> 403
                unauth_status, _ = asgi_request(
                    "PATCH",
                    "/api/products/prod-01",
                    body={"price": 99},
                )
                self.assertEqual(unauth_status, 403)

                # Create with X-Admin-Key -> 201
                create_status, created = asgi_request(
                    "POST",
                    "/api/products",
                    headers={"X-Admin-Key": "dev-admin"},
                    body={
                        "brand": "UNeed Lab",
                        "name": {"ar": "سماعة", "en": "Lab Audio Dock"},
                        "description": {"ar": "وصف", "en": "Compact audio dock"},
                        "categoryId": "electronics-gadgets",
                        "price": 199,
                        "images": ["products/UNeed - Studio ANC Headphones.png"],
                        "tags": ["audio"],
                        "variants": [
                            {
                                "color": "Black",
                                "colorName": {"ar": "أسود", "en": "Black"},
                                "colorHex": "#131118",
                                "size": "Regular",
                                "stock": 6,
                            }
                        ],
                    },
                )
                self.assertEqual(create_status, 201)
                new_id = created["id"]

                # Patch price & stock -> 200
                vid = created["variants"][0]["id"]
                patch_status, updated = asgi_request(
                    "PATCH",
                    f"/api/products/{new_id}",
                    headers={"X-Admin-Key": "dev-admin"},
                    body={"price": 210, "variantStock": {vid: 9}},
                )
                self.assertEqual(patch_status, 200)
                self.assertEqual(updated["price"], 210)
                self.assertEqual(updated["variants"][0]["stock"], 9)

                # Delete -> 200
                del_status, del_body = asgi_request(
                    "DELETE",
                    f"/api/products/{new_id}",
                    headers={"X-Admin-Key": "dev-admin"},
                )
                self.assertEqual(del_status, 200)
                self.assertTrue(del_body["deleted"])


if __name__ == "__main__":
    unittest.main()
