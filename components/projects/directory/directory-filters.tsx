import { SlidersHorizontal } from "lucide-react";
import { categories } from "@/components/projects/categories/categories";
import { MobileDrawer } from "@/components/shared/mobile-drawer";
import { Button } from "@/components/ui/controls/button";
import { DrawerClose } from "@/components/ui/drawer/drawer-close";
import { DrawerFooter } from "@/components/ui/drawer/drawer-footer";
import { displayLabel } from "@/lib/utils";
import { useFilters } from "./change-filter";
import { platformIcons } from "@/lib/project-platforms";
import { platforms, campuses, sortIcons, sorts } from "./filter-options";
import { FilterSelect } from "./filter-select";

export function DirectoryFilters({
  category,
  campus,
  platform,
  sort,
  resultLabel,
}: {
  category: string;
  campus: string;
  platform: string;
  sort: string;
  resultLabel: string;
}) {
  const { changeFilter, resetFilters } = useFilters();
  const sharedFilters = [
    { name: "campus", label: "Campus", value: campus, items: campuses },
    {
      name: "platform",
      label: "Platform",
      value: platform,
      items: platforms,
      icons: platformIcons,
    },
  ] as const;
  const filters = [
    { name: "category", label: "Category", value: category, items: categories },
    ...sharedFilters,
  ] as const;
  const active =
    filters.filter(({ value, items }) => value !== items[0]).length +
    Number(sort !== sorts[0]);

  return (
    <>
      <div className="hidden gap-2 lg:flex">
        {sharedFilters.map((filter) => (
          <FilterSelect key={filter.name} {...filter} />
        ))}
        <FilterSelect
          label="Sort By"
          value={sort}
          items={sorts}
          icons={sortIcons}
          name="sort"
        />
      </div>
      <MobileDrawer
        title="Filters And Sort"
        trigger={
          <Button
            variant="outline"
            className="frosted-glass! relative h-10 max-sm:w-10 max-sm:p-0 lg:hidden"
          >
            <SlidersHorizontal />
            <span className="max-sm:sr-only">Filters And Sort</span>
            {active > 0 && (
              <span className="grid size-4 place-items-center rounded-full bg-primary text-[10px] text-primary-foreground max-sm:absolute max-sm:-top-1 max-sm:-right-1">
                {active}
                <span className="sr-only"> Active</span>
              </span>
            )}
          </Button>
        }
      >
        <div className="space-y-4 overflow-y-auto px-4 py-2">
          {filters.map((filter) => (
            <div key={filter.name} className="space-y-1.5">
              <div className="text-sm font-medium">{filter.label}</div>
              <FilterSelect {...filter} />
            </div>
          ))}
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Sort By</legend>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(sortIcons).map(([name, Icon]) => (
                <Button
                  key={name}
                  variant="outline"
                  className="h-11 justify-start gap-2 text-sm aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-accent-foreground"
                  aria-pressed={sort === name}
                  onClick={() => changeFilter("sort", name)}
                >
                  <Icon />
                  {displayLabel(name)}
                </Button>
              ))}
            </div>
          </fieldset>
        </div>
        <DrawerFooter className="shrink-0 flex-row">
          <Button
            variant="outline"
            className="h-11 px-5 text-sm"
            disabled={!active}
            onClick={resetFilters}
          >
            Reset
          </Button>
          <DrawerClose asChild>
            <Button className="h-11 flex-1 text-sm" aria-live="polite">
              Show {resultLabel}
            </Button>
          </DrawerClose>
        </DrawerFooter>
      </MobileDrawer>
    </>
  );
}
