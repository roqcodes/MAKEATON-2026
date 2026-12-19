"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { erpNavigation } from "@/config/navigation";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";

const flatNav = erpNavigation.flatMap((g) =>
  g.items.map((item) => ({ ...item, group: g.label })),
);

type CommandPaletteProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function CommandPalette({ open: controlledOpen, onOpenChange }: CommandPaletteProps = {}) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? (onOpenChange ?? (() => {})) : setInternalOpen;

  const onSelect = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router, setOpen],
  );

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (isControlled) {
          onOpenChange?.(!controlledOpen);
        } else {
          setInternalOpen((o) => !o);
        }
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [controlledOpen, isControlled, onOpenChange]);

  return (
    <CommandDialog open={open} onOpenChange={setOpen} title="Navigate AgriGrid">
      <CommandInput placeholder="Jump to module…" />
      <CommandList>
        <CommandEmpty>No modules found.</CommandEmpty>
        {erpNavigation.map((group, idx) => (
          <div key={group.label}>
            {idx > 0 ? <CommandSeparator /> : null}
            <CommandGroup heading={group.label}>
              {group.items
                .filter((i) => !i.disabled)
                .map((item) => (
                  <CommandItem
                    key={item.href}
                    value={`${item.title} ${group.label}`}
                    onSelect={() => onSelect(item.href)}
                  >
                    <item.icon />
                    {item.title}
                  </CommandItem>
                ))}
            </CommandGroup>
          </div>
        ))}
        <CommandSeparator />
        <CommandGroup heading="Development">
          <CommandItem value="design system showcase" onSelect={() => onSelect("/dev/design-system")}>
            Design system showcase
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

export const commandNavItems = flatNav;