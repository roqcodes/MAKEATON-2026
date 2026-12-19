"use client";

import Link from "next/link";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

export function UserMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" className="rounded-full" />}>
        <Avatar className="size-8">
          <AvatarFallback className="bg-primary/10 text-primary text-xs">DR</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel>
          <div className="flex flex-col gap-0.5">
            <span>Demo Manager</span>
            <span className="text-xs font-normal text-muted-foreground">manager@dharti.demo</span>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/admin/settings" />}>Organization settings</DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/login" />}>Sign in (Supabase)</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}