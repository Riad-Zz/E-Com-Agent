from pathlib import Path
import shutil
import tempfile
import unittest
from unittest.mock import patch

from apps.api.services import cart_service
from apps.api.tests.test_products import asgi_request


class TestCartApiAndService(unittest.TestCase):
    def test_cart_crud_stock_validation_and_clamping(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            carts_file = tmp_dir / "carts.json"
            shutil.copy2(cart_service.CARTS_DATA_PATH, carts_file)

            with patch.object(cart_service, "CARTS_DATA_PATH", carts_file):
                # Existing seeded cart for user-sara
                s1, get_res = asgi_request("GET", "/api/cart/user-sara")
                self.assertEqual(s1, 200)
                self.assertEqual(len(get_res["items"]), 1)
                self.assertEqual(get_res["items"][0]["productId"], "prod-06")

                # Add valid variant (prod-21 / v-21-bk-reg stock=15)
                s2, add_res = asgi_request(
                    "POST",
                    "/api/cart/user-sara/items",
                    body={
                        "productId": "prod-21",
                        "variantId": "v-21-bk-reg",
                        "quantity": 2,
                    },
                )
                self.assertEqual(s2, 200)
                self.assertTrue(add_res["ok"])
                self.assertIsNone(add_res["reason"])
                added = next(
                    i for i in add_res["items"] if i["productId"] == "prod-21"
                )
                self.assertEqual(added["quantity"], 2)

                # Adding over available stock caps quantity cleanly
                s3, cap_res = asgi_request(
                    "POST",
                    "/api/cart/user-sara/items",
                    body={
                        "productId": "prod-21",
                        "variantId": "v-21-bk-reg",
                        "quantity": 99,
                    },
                )
                self.assertEqual(s3, 200)
                self.assertTrue(cap_res["ok"])
                self.assertEqual(cap_res["reason"], "capped")
                capped = next(
                    i for i in cap_res["items"] if i["productId"] == "prod-21"
                )
                self.assertEqual(capped["quantity"], 15)

                # Adding out-of-stock variant (prod-07 / v-07-bl-l stock=0) returns out_of_stock
                s4, oos_res = asgi_request(
                    "POST",
                    "/api/cart/user-sara/items",
                    body={
                        "productId": "prod-07",
                        "variantId": "v-07-bl-l",
                        "quantity": 1,
                    },
                )
                self.assertEqual(oos_res["ok"], False)
                self.assertEqual(oos_res["reason"], "out_of_stock")
                self.assertEqual(s4, 200)

                # Invalid variant returns 400
                s5, _ = asgi_request(
                    "POST",
                    "/api/cart/user-sara/items",
                    body={
                        "productId": "prod-21",
                        "variantId": "nonexistent-var",
                        "quantity": 1,
                    },
                )
                self.assertEqual(s5, 400)


if __name__ == "__main__":
    unittest.main()

