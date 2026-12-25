type Node = { type: string; depth?: number; children?: Node[] };

/**
 * Remark plugin: nests the post's headings under the page's h1 without skipping a level,
 * whichever level the author starts at.
 */
export function headingLevels() {
  return (root: Node) => {
    const open: number[] = []; // written depths of the headings around the current one
    const visit = (node: Node) => {
      if (node.type === "heading" && node.depth) {
        while (open.length > 0 && open[open.length - 1] >= node.depth) open.pop();
        open.push(node.depth);
        node.depth = Math.min(open.length + 1, 6);
      }
      node.children?.forEach(visit);
    };
    visit(root);
  };
}
