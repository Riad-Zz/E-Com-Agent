import { beforeEach, describe, expect, it } from "vitest";
import { arDictionary } from "@/dictionaries/ar";
import { enDictionary } from "@/dictionaries/en";
import { getDictionary } from "@/dictionaries";
import { useLocaleStore } from "@/stores/use-locale-store";

describe("UNeed Task 4: Bilingual ar-SA RTL / en LTR engine", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.cookie = "uneed_locale=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    useLocaleStore.setState({ locale: "ar", dir: "rtl" });
  });

  it("defaults to Saudi Arabic (ar) with RTL direction and matching dictionary keys", () => {
    const state = useLocaleStore.getState();
    expect(state.locale).toBe("ar");
    expect(state.dir).toBe("rtl");
    expect(Object.keys(arDictionary)).toEqual(Object.keys(enDictionary));
    expect(getDictionary("ar").nav.home).toBeTruthy();
    expect(getDictionary("en").nav.home).toBe("Home");
  });

  it("toggles cleanly between ar (rtl) and en (ltr), updating document attributes and storage", () => {
    useLocaleStore.getState().toggleLocale();
    expect(useLocaleStore.getState().locale).toBe("en");
    expect(useLocaleStore.getState().dir).toBe("ltr");
    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.dir).toBe("ltr");
    expect(window.localStorage.getItem("uneed_locale")).toBe("en");

    useLocaleStore.getState().toggleLocale();
    expect(useLocaleStore.getState().locale).toBe("ar");
    expect(useLocaleStore.getState().dir).toBe("rtl");
    expect(document.documentElement.lang).toBe("ar");
    expect(document.documentElement.dir).toBe("rtl");
  });
});
