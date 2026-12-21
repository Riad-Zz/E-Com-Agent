from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from pydantic import BaseModel

from agent.tools.cart_tools import AddToCartArgs, add_to_cart
from agent.tools.product_tools import (
    GetProductDetailsArgs,
    SearchProductsArgs,
    get_product_details,
    search_products,
)


@dataclass(frozen=True)
class ToolSpec:
    """Declarative specification for an agent tool."""

    name: str
    description: str
    args_schema: type[BaseModel]
    handler: Callable[..., Any]


class ToolRegistry:
    """Registry mapping tool names to validated schemas and execution handlers."""

    def __init__(self) -> None:
        self._tools: dict[str, ToolSpec] = {}

    def register(self, spec: ToolSpec) -> None:
        self._tools[spec.name] = spec

    def get(self, name: str) -> ToolSpec:
        if name not in self._tools:
            raise KeyError(f"Tool '{name}' is not registered.")
        return self._tools[name]

    def list_tools(self) -> list[ToolSpec]:
        return list(self._tools.values())


def create_default_tool_registry() -> ToolRegistry:
    """Build the default registry of backend e-commerce product tools."""
    registry = ToolRegistry()
    registry.register(
        ToolSpec(
            name="search_products",
            description=(
                "Search and filter storefront products by keywords, category, brand, "
                "price bounds, stock availability, sort order, and result limit."
            ),
            args_schema=SearchProductsArgs,
            handler=search_products,
        )
    )
    registry.register(
        ToolSpec(
            name="get_product_details",
            description=(
                "Retrieve full details and per-variant stock for a specific product "
                "by product ID, slug, or name."
            ),
            args_schema=GetProductDetailsArgs,
            handler=get_product_details,
        )
    )
    registry.register(
        ToolSpec(
            name="add_to_cart",
            description=(
                "Add a resolved product variant and quantity to the user's shopping cart "
                "with live backend stock validation."
            ),
            args_schema=AddToCartArgs,
            handler=add_to_cart,
        )
    )
    return registry


DEFAULT_TOOL_REGISTRY = create_default_tool_registry()

