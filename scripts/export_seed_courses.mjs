#!/usr/bin/env node
/**
 * Export web/courses-data.js COURSES → app/seed/courses.json
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const dataUrl = pathToFileURL(join(root, "web", "courses-data.js")).href;
const outPath = join(root, "app", "seed", "courses.json");

const { COURSES } = await import(dataUrl);

function flattenTree(root, courseId) {
  const nodes = [];
  function walk(node, parentId, sortOrder) {
    const childGroups = (node.childGroups || []).map((g) => ({
      relation: g.relation === "sequence" ? "sequence" : "parallel",
      childIds: (g.children || []).map((c) => c.id),
    }));
    nodes.push({
      id: node.id,
      parent_id: parentId,
      title: node.title || "",
      description: node.desc || node.description || "",
      sort_order: sortOrder,
      child_groups: childGroups,
      resources: Array.isArray(node.resources) ? node.resources : undefined,
    });
    const children = node.children || [];
    children.forEach((child, i) => walk(child, node.id, i));
  }
  walk(root, null, 0);
  return nodes;
}

/** Ensure node ids are globally unique; prefix with courseId: on collision. */
function uniquifyNodeIds(courses) {
  const seen = new Map(); // id -> courseId that claimed it
  for (const course of courses) {
    const remap = new Map();
    for (const node of course.nodes) {
      const raw = node.id;
      if (seen.has(raw) && seen.get(raw) !== course.id) {
        remap.set(raw, `${course.id}:${raw}`);
      } else if (!seen.has(raw)) {
        seen.set(raw, course.id);
      }
    }
    if (remap.size === 0) continue;
    for (const node of course.nodes) {
      if (remap.has(node.id)) node.id = remap.get(node.id);
      if (node.parent_id && remap.has(node.parent_id)) {
        node.parent_id = remap.get(node.parent_id);
      }
      for (const g of node.child_groups || []) {
        g.childIds = g.childIds.map((cid) => remap.get(cid) || cid);
      }
    }
    // register remapped ids
    for (const node of course.nodes) {
      seen.set(node.id, course.id);
    }
  }
}

const courses = COURSES.map((c) => {
  const tree = (c.trees && c.trees[0]) || null;
  const root = tree && tree.root;
  if (!root) {
    throw new Error(`Course ${c.id} has no tree root`);
  }
  const nodes = flattenTree(root, c.id);
  return {
    id: c.id,
    title: c.name || c.title || c.id,
    subject: c.grade || null,
    meta: {
      color: c.color || null,
      treeColor: c.treeColor ?? null,
      treeId: tree.id || null,
      treeTitle: tree.title || null,
    },
    nodes: nodes.map(({ resources, ...rest }) => {
      // keep resources in meta per-node via optional field on seed
      if (resources) rest.resources = resources;
      return rest;
    }),
  };
});

uniquifyNodeIds(courses);

const payload = { courses };
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n", "utf8");
console.log(`Wrote ${courses.length} courses → ${outPath}`);
const totalNodes = courses.reduce((n, c) => n + c.nodes.length, 0);
console.log(`Total nodes: ${totalNodes}`);
