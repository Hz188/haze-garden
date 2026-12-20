import React, { Suspense } from "react";
import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { getGardenData } from "@/lib/heptabase/fetch";
import { StackedGarden } from "@/components/StackedGarden";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "数字花园漫游",
  description: "横向堆叠卡片模式，顺着双向链接自由漫游思考脉络。",
};

export default async function GardenPage() {
  const garden = await getGardenData();
  const defaultCardId =
    garden.cardsById[siteConfig.specialCards.about]?.id ||
    garden.cards[0]?.id ||
    "";

  return (
    <Suspense
      fallback={
        <div className="flex h-[60vh] items-center justify-center text-sm text-zinc-400">
          正在加载数字花园...
        </div>
      }
    >
      <StackedGarden
        cardsById={garden.cardsById}
        mentionMap={garden.mentionMap}
        defaultCardId={defaultCardId}
      />
    </Suspense>
  );
}
