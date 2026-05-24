import { MenuPage } from "@/components/menu/menu-page";
import { getMenuData } from "@/lib/menu/get-menu-data";
import type { MenuCategory } from "@/types/menu";

type MenuPageSearchParams = {
  combo?: string;
  type?: string;
};

export const dynamic = "force-dynamic";

export default async function Page({
  searchParams,
}: {
  searchParams?: Promise<MenuPageSearchParams>;
}) {
  const params = await searchParams;
  const menuData = await getMenuData();
  const initialComboId = params?.combo;
  const initialCategory: MenuCategory | "all" =
    initialComboId || params?.type === "combo" ? "combo" : "all";

  return (
    <MenuPage
      initialCategory={initialCategory}
      initialComboId={initialComboId}
      key={`${initialCategory}-${initialComboId ?? "none"}`}
      menuData={menuData}
    />
  );
}
