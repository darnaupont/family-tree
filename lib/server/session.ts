import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { normalizeTree } from "@/lib/family/tree";
import type { Tree } from "@/lib/family/types";

export interface CurrentUser {
  id: string;
  email: string;
}

/** The signed-in user, checked with Supabase Auth. Redirects to login otherwise. */
export async function requireUser(next = "/"): Promise<CurrentUser> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect(next === "/" ? "/login" : `/login?next=${encodeURIComponent(next)}`);
  return { id: data.user.id, email: data.user.email ?? "" };
}

export interface TreeSummary {
  id: string;
  name: string;
  personCount: number;
  updatedAt: string;
}

/** The signed-in user's trees, most recently edited first. Row-level security limits them to the owner. */
export async function listTrees(): Promise<TreeSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trees")
    .select("id, name, person_count, updated_at")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(`Could not load your trees: ${error.message}`);
  return data.map((r) => ({
    id: r.id,
    name: r.name,
    personCount: r.person_count,
    updatedAt: r.updated_at,
  }));
}

/** One tree, or null if it doesn't exist or belongs to someone else. */
export async function getTree(id: string): Promise<{ tree: Tree; version: number } | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trees")
    .select("name, people, version")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not load the tree: ${error.message}`);
  if (!data) return null;
  return { tree: normalizeTree({ name: data.name, people: data.people }), version: data.version };
}
