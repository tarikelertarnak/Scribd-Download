(() => {
  // Scribd-Download/engines/studocu/lib/layout.js
  var round1 = (value) => Math.round(value * 10) / 10;
  var num = (value) => Number(value) || 0;
  function cssColorToHex(color) {
    const text = String(color || "").trim().toLowerCase();
    let match = text.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
    if (match) {
      return match.slice(1, 4).map((part) => Math.min(255, parseInt(part, 10)).toString(16).padStart(2, "0")).join("").toUpperCase();
    }
    match = text.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
    if (match) {
      let value = match[1];
      if (value.length === 3) value = [...value].map((char) => char + char).join("");
      return value.toUpperCase();
    }
    return null;
  }
  var NO_SPACE_BEFORE = /* @__PURE__ */ new Set([...".,;:!?)]}%\u2019\u201D'"]);
  var NO_SPACE_AFTER = /* @__PURE__ */ new Set([..."([{\u2018\u201C$"]);
  var LIST_MARKER = /^\s*(?:[•●▪■‣⁃◦·\-–—*]|\(?(?:\d{1,3}|[a-zA-Z]|[ivxlcdm]{1,6})[.)])\s/;
  function startsWithListMarker(text) {
    return LIST_MARKER.test(text || "");
  }
  function runStyle(run2) {
    const size = num(run2.size);
    let spacing = num(run2.spacing);
    if (Math.abs(spacing) < 0.04 * size || (run2.text || "").trim().length < 4) spacing = 0;
    return [run2.font || "", round1(size), cssColorToHex(run2.color), Boolean(run2.bold), Boolean(run2.italic), round1(spacing)];
  }
  var sameStyle = (a2, b2) => a2.length === b2.length && a2.every((value, index) => value === b2[index]);
  function estimatedWidth(run2) {
    const text = run2.text || "";
    const estimate = text.trimEnd().length * 0.6 * num(run2.size);
    const measured = num(run2.w);
    if (measured <= 0) return estimate;
    return estimate > 0 ? Math.min(measured, estimate) : measured;
  }
  function lineWidths(visibleRuns, segments, tabular) {
    if (tabular || !visibleRuns.length) return [0, 0];
    if (!visibleRuns.every((run2) => num(run2.vw) > 0 && num(run2.fw) > 0)) return [0, 0];
    const left = Math.min(...visibleRuns.map((run2) => num(run2.vx) || run2.x));
    const right = Math.max(...visibleRuns.map((run2) => (num(run2.vx) || run2.x) + num(run2.vw)));
    const glyphs = visibleRuns.reduce((sum, run2) => sum + num(run2.fw), 0);
    const countSpaces = (text) => (text.match(/ /g) || []).length;
    const innerSpaces = visibleRuns.reduce((sum, run2) => sum + countSpaces(run2.text.replace(/ /g, " ").trim()), 0);
    const lineText2 = segments.map((segment) => segment.text).join("");
    const boundarySpaces = Math.max(0, countSpaces(lineText2) - innerSpaces);
    const spaceWidth = visibleRuns.reduce((sum, run2) => sum + num(run2.sw), 0) / visibleRuns.length;
    return [Math.max(0, right - left), glyphs + boundarySpaces * spaceWidth];
  }
  function buildLines(runs) {
    const cleaned = [];
    for (const run2 of runs || []) {
      let text = (run2.text || "").replace(/ /g, " ");
      if (!text) continue;
      const stripped = text.trim();
      if (stripped.length === 1 && stripped >= "\uE000" && stripped <= "\uF8FF") {
        text = text.replace(stripped, "\u2022");
      }
      cleaned.push({ ...run2, text, size: num(run2.size) || 1 });
    }
    cleaned.sort((a2, b2) => a2.y - b2.y || a2.x - b2.x);
    const grouped = [];
    for (const run2 of cleaned) {
      const group = grouped[grouped.length - 1];
      if (group) {
        const anchor = group.anchor;
        const tolerance = Math.max(1.5, 0.45 * Math.max(run2.size, anchor.size));
        if (Math.abs(run2.y - anchor.y) <= tolerance) {
          group.runs.push(run2);
          if (run2.text.trim()) group.anchor = run2;
          continue;
        }
      }
      grouped.push({ y: run2.y, anchor: run2, runs: [run2] });
    }
    const lines = [];
    for (const group of grouped) {
      const lineRuns = [...group.runs].sort((a2, b2) => a2.x - b2.x);
      let segments = [];
      let previous = null;
      let previousVisible = null;
      const tabStops = [];
      for (const run2 of lineRuns) {
        let text = run2.text;
        if (previous && segments.length) {
          const gap = run2.x - (previous.x + num(previous.w));
          const size = Math.min(run2.size, previous.size);
          let columnGap = 0;
          let columnSize = size;
          if (previousVisible) {
            columnGap = run2.x - (previousVisible.x + estimatedWidth(previousVisible));
            columnSize = Math.max(run2.size, previousVisible.size);
          }
          const before = segments[segments.length - 1].text;
          if (columnGap > 2.5 * columnSize && text.trim()) {
            for (let i2 = segments.length - 1; i2 >= 0; i2--) {
              segments[i2].text = segments[i2].text.trimEnd();
              if (segments[i2].text) break;
            }
            text = `	${text.trimStart()}`;
            tabStops.push(run2.x);
          } else if (before && gap > 0.2 * size && !text.startsWith(" ") && !before.endsWith(" ") && !NO_SPACE_BEFORE.has(text[0]) && !NO_SPACE_AFTER.has(before[before.length - 1])) {
            text = ` ${text}`;
          }
        }
        const style = runStyle(run2);
        const last = segments[segments.length - 1];
        if (last && sameStyle(last.style, style)) last.text += text;
        else segments.push({ text, style });
        previous = run2;
        if (run2.text.trim()) previousVisible = run2;
      }
      if (segments.length) {
        segments[0].text = segments[0].text.trimStart();
        segments[segments.length - 1].text = segments[segments.length - 1].text.trimEnd();
      }
      segments = segments.filter((segment) => segment.text);
      if (!segments.length || !segments.map((segment) => segment.text).join("").trim()) continue;
      const visibleRuns = lineRuns.filter((run2) => run2.text.trim());
      const visible = visibleRuns.length ? visibleRuns : lineRuns;
      const [widthOriginal, widthWord] = lineWidths(visible, segments, tabStops.length > 0);
      lines.push({
        x: Math.min(...visible.map((run2) => run2.x)),
        x_end: Math.max(...visible.map((run2) => run2.x + estimatedWidth(run2))),
        y: Math.min(...visible.map((run2) => run2.y)),
        size: Math.max(...visible.map((run2) => run2.size)),
        tabular: tabStops.length > 0,
        tab_stops: tabStops,
        segments,
        width_original: widthOriginal,
        width_word: widthWord
      });
    }
    return lines;
  }
  var lineText = (line) => line.segments.map((segment) => segment.text).join("");
  function buildParagraphs(lines, pageWidth = 0) {
    const groups = [];
    const rightEdge = Math.max(0, ...lines.map((line) => line.x_end));
    for (const line of lines) {
      const current = groups[groups.length - 1];
      if (current) {
        const first = current.lines[0];
        const previous = current.lines[current.lines.length - 1];
        const size = Math.max(line.size, previous.size);
        const gap = line.y - previous.y;
        const sameSize = Math.abs(line.size - previous.size) <= 0.15 * size;
        const close = gap > 0 && gap <= 1.8 * size;
        let aligned;
        if (current.list) {
          aligned = first.x - size <= line.x && line.x <= first.x + 5 * size;
        } else {
          aligned = Math.abs(line.x - previous.x) <= 1.5 * size;
          if (current.lines.length === 1 && first.x - 5 * size < line.x && line.x < first.x) aligned = true;
        }
        const left = Math.min(...current.lines.map((entry) => entry.x));
        const previousShort = rightEdge > left && previous.x_end - left < 0.75 * (rightEdge - left);
        const previousEnd = lineText(previous).trimEnd().slice(-1);
        const leadIn = line.segments[0].style[3] && !previous.segments[previous.segments.length - 1].style[3] && [".", "!", "?", ":"].includes(previousEnd);
        const newItem = startsWithListMarker(lineText(line)) || leadIn || line.tabular || previous.tabular;
        if (sameSize && close && aligned && !previousShort && !newItem) {
          current.lines.push(line);
          continue;
        }
      }
      groups.push({ lines: [line], list: startsWithListMarker(lineText(line)) });
    }
    return groups.map((group) => {
      const paragraphLines = group.lines;
      const segments = [];
      paragraphLines.forEach((line, index) => {
        const lineSegments = line.segments.map((segment) => ({ ...segment }));
        if (index > 0 && segments.length) {
          const last2 = segments[segments.length - 1];
          const joiner = last2.text.endsWith("-") ? "" : " ";
          if (sameStyle(lineSegments[0].style, last2.style)) last2.text += joiner + lineSegments.shift().text;
          else last2.text += joiner;
        }
        segments.push(...lineSegments);
      });
      const tabStops = paragraphLines.flatMap((line) => line.tab_stops || []);
      const size = Math.max(...paragraphLines.map((line) => line.size));
      let centered = false;
      if (pageWidth > 0 && !tabStops.length) {
        centered = paragraphLines.every(
          (line) => Math.abs((line.x + line.x_end) / 2 - pageWidth / 2) <= 0.04 * pageWidth && line.x > 0.12 * pageWidth
        );
        if (paragraphLines.length === 1) {
          const line = paragraphLines[0];
          centered = centered && line.x_end - line.x < 0.7 * pageWidth;
        } else {
          const lefts = paragraphLines.map((line) => line.x);
          const centers = paragraphLines.map((line) => (line.x + line.x_end) / 2);
          centered = centered && Math.max(...lefts) - Math.min(...lefts) > 0.5 * size && Math.max(...centers) - Math.min(...centers) <= 0.03 * pageWidth;
        }
        centered = centered && !startsWithListMarker(lineText(paragraphLines[0]));
      }
      const widthWord = paragraphLines.reduce((sum, line) => sum + (line.width_word || 0), 0);
      const widthOriginal = paragraphLines.reduce((sum, line) => sum + (line.width_original || 0), 0);
      const last = paragraphLines[paragraphLines.length - 1];
      return {
        x: paragraphLines[0].x,
        x_wrap: paragraphLines.length > 1 ? Math.min(...paragraphLines.slice(1).map((line) => line.x)) : paragraphLines[0].x,
        x_end: Math.max(...paragraphLines.map((line) => line.x_end)),
        y: paragraphLines[0].y,
        y_end: last.y + last.size,
        size,
        line_count: paragraphLines.length,
        width_ratio: widthWord > 0 ? widthOriginal / widthWord : null,
        centered,
        list: group.list,
        tab_stops: tabStops,
        segments
      };
    });
  }
  function paragraphText(paragraph) {
    return paragraph.segments.map((segment) => segment.text).join("");
  }
  function attachImageBullets(paragraphs, images) {
    const sizes = paragraphs.map((paragraph) => paragraph.size).sort((a2, b2) => a2 - b2);
    if (!sizes.length) return [...images];
    const bodySize = sizes[Math.floor(sizes.length / 2)];
    const remaining = [];
    for (const image of images) {
      if (!(image.w > 0 && image.w <= 1.5 * bodySize)) {
        remaining.push(image);
        continue;
      }
      const marked = paragraphs.filter((paragraph) => {
        const distance = paragraph.x - (image.x + image.w);
        return distance >= 0 && distance <= 4 * paragraph.size && image.y - 0.8 * paragraph.size <= paragraph.y && paragraph.y <= image.y + image.h && !startsWithListMarker(paragraphText(paragraph));
      });
      if (!marked.length) {
        remaining.push(image);
        continue;
      }
      for (const paragraph of marked) {
        const first = paragraph.segments[0].style;
        paragraph.segments.unshift({ text: "\u2022 ", style: [first[0], first[1], first[2], false, false, 0] });
        if ((paragraph.line_count || 1) === 1) paragraph.x_wrap = paragraph.x;
        paragraph.x = image.x;
        paragraph.list = true;
      }
    }
    return remaining;
  }
  function isOpaqueImage(src) {
    const text = String(src || "").toLowerCase();
    if (text.startsWith("data:")) return text.startsWith("data:image/jpeg") || text.startsWith("data:image/jpg");
    const path = text.split(/[?#]/)[0];
    return path.endsWith(".jpg") || path.endsWith(".jpeg");
  }
  function removeCoveredRuns(runs, images, pageWidth = 0, pageHeight = 0) {
    const pageArea = num(pageWidth) * num(pageHeight);
    const covers = (images || []).filter(
      (image) => image.z !== void 0 && image.z !== null && (pageArea <= 0 || image.w * image.h < 0.4 * pageArea)
    );
    const all = [...runs || []];
    if (!covers.length) return all;
    const overlappedByHigherText = (run2, size) => {
      const start = run2.x;
      const end = run2.x + estimatedWidth(run2);
      return all.some(
        (other) => other !== run2 && num(other.z) > run2.z && (other.text || "").trim() && Math.abs(other.y - run2.y) <= 0.5 * size && Math.min(end, other.x + estimatedWidth(other)) - Math.max(start, other.x) > 0.3 * (end - start)
      );
    };
    return all.filter((run2) => {
      if (run2.z === void 0 || run2.z === null || !(run2.text || "").trim()) return true;
      const size = num(run2.size);
      const centerX = run2.x + estimatedWidth(run2) / 2;
      const centerY = run2.y + 0.4 * size;
      const covering = covers.filter(
        (image) => image.z > run2.z && image.x <= centerX && centerX <= image.x + image.w && image.y <= centerY && centerY <= image.y + image.h
      );
      if (covering.some((image) => isOpaqueImage(image.src))) return false;
      if (covering.length && overlappedByHigherText(run2, size)) return false;
      return true;
    });
  }
  function convertLineImagesToText(runs, images, pageWidth = 0) {
    const result = [...runs || []];
    const remaining = [];
    const textRuns = result.filter((run2) => (run2.text || "").trim());
    for (const image of images || []) {
      const isLine = image.h > 0 && image.h <= 3 && image.w >= 3 * image.h;
      if (!isLine || pageWidth && image.w > 0.4 * pageWidth) {
        remaining.push(image);
        continue;
      }
      const lineRuns = textRuns.filter((run2) => run2.y <= image.y && image.y <= run2.y + 1.4 * num(run2.size));
      const neighbours = lineRuns.filter(
        (run2) => Math.abs(run2.x + estimatedWidth(run2) - image.x) <= 3 * run2.size || Math.abs(run2.x - (image.x + image.w)) <= 3 * run2.size
      );
      if (!neighbours.length) {
        remaining.push(image);
        continue;
      }
      const model = neighbours.reduce((best, run2) => Math.abs(run2.x - image.x) < Math.abs(best.x - image.x) ? run2 : best);
      const size = num(model.size) || 1;
      const count = Math.max(2, Math.round(image.w / (0.5 * size)));
      result.push({ ...model, text: "_".repeat(count), x: image.x, w: image.w, bold: false, italic: false });
    }
    return [result, remaining];
  }
  function layoutPage(page) {
    const width = num(page.width);
    const height = num(page.height);
    let images = page.images || [];
    let runs = removeCoveredRuns(page.runs, images, width, height);
    [runs, images] = convertLineImagesToText(runs, images, width);
    const paragraphs = buildParagraphs(buildLines(runs), width);
    images = attachImageBullets(paragraphs, images);
    const blocks = paragraphs.map((paragraph) => ({ type: "paragraph", ...paragraph }));
    for (const image of images) {
      let behind = paragraphs.some(
        (paragraph) => Math.min(image.y + image.h, paragraph.y_end) - Math.max(image.y, paragraph.y) > 1
      );
      behind = behind || images.some(
        (other) => other !== image && Math.min(image.y + image.h, other.y + other.h) - Math.max(image.y, other.y) > 1
      );
      behind = behind || image.h <= 6;
      blocks.push({ type: "image", ...image, behind });
    }
    blocks.sort((a2, b2) => round1(a2.y) - round1(b2.y) || a2.x - b2.x);
    return blocks;
  }
  function renderText(pages) {
    const parts = [];
    for (const page of pages || []) {
      const paragraphs = layoutPage(page).filter((block) => block.type === "paragraph").map(paragraphText);
      parts.push(`===== Page ${page.pageNum} =====`);
      parts.push(paragraphs.join("\n\n"));
    }
    return `${parts.join("\n\n").trimEnd()}
`;
  }
  function footerKey(block) {
    return paragraphText(block).replace(/\s+/g, " ").replace(/\d+/g, "#").trim().toLowerCase();
  }
  function findRepeatingFooters(pages, pageBlocks, zone = 0.85) {
    if (pages.length < 3) return /* @__PURE__ */ new Set();
    const counts = /* @__PURE__ */ new Map();
    pages.forEach((page, index) => {
      const height = num(page.height);
      if (height <= 0) return;
      const seen = /* @__PURE__ */ new Set();
      const flow = pageBlocks[index].filter((block) => !block.behind);
      for (let i2 = flow.length - 1; i2 >= 0; i2--) {
        const block = flow[i2];
        if (block.type !== "paragraph" || block.y < zone * height || (block.line_count || 1) > 2) break;
        seen.add(footerKey(block));
      }
      for (const key of seen) counts.set(key, (counts.get(key) || 0) + 1);
    });
    const minimum = Math.max(2, Math.floor(0.2 * pages.length));
    return new Set([...counts].filter(([key, count]) => key && count >= minimum).map(([key]) => key));
  }

  // Scribd-Download/engines/studocu/lib/zip.js
  var CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n2 = 0; n2 < 256; n2++) {
      let c2 = n2;
      for (let k = 0; k < 8; k++) c2 = c2 & 1 ? 3988292384 ^ c2 >>> 1 : c2 >>> 1;
      table[n2] = c2 >>> 0;
    }
    return table;
  })();
  function crc32(bytes) {
    let crc = 4294967295;
    for (let i2 = 0; i2 < bytes.length; i2++) crc = CRC_TABLE[(crc ^ bytes[i2]) & 255] ^ crc >>> 8;
    return (crc ^ 4294967295) >>> 0;
  }
  async function deflate(bytes) {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  async function createZip(entries) {
    const encoder = new TextEncoder();
    const parts = [];
    const central = [];
    let offset = 0;
    for (const entry of entries) {
      const name = encoder.encode(entry.name);
      const raw = typeof entry.data === "string" ? encoder.encode(entry.data) : entry.data;
      const crc = crc32(raw);
      let method = 0;
      let body = raw;
      if (!entry.store && raw.length > 0) {
        const packed = await deflate(raw);
        if (packed.length < raw.length) {
          method = 8;
          body = packed;
        }
      }
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 67324752, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 2048, true);
      local.setUint16(8, method, true);
      local.setUint16(10, 0, true);
      local.setUint16(12, 33, true);
      local.setUint32(14, crc, true);
      local.setUint32(18, body.length, true);
      local.setUint32(22, raw.length, true);
      local.setUint16(26, name.length, true);
      local.setUint16(28, 0, true);
      parts.push(new Uint8Array(local.buffer), name, body);
      const record = new DataView(new ArrayBuffer(46));
      record.setUint32(0, 33639248, true);
      record.setUint16(4, 20, true);
      record.setUint16(6, 20, true);
      record.setUint16(8, 2048, true);
      record.setUint16(10, method, true);
      record.setUint16(12, 0, true);
      record.setUint16(14, 33, true);
      record.setUint32(16, crc, true);
      record.setUint32(20, body.length, true);
      record.setUint32(24, raw.length, true);
      record.setUint16(28, name.length, true);
      record.setUint32(42, offset, true);
      central.push(new Uint8Array(record.buffer), name);
      offset += 30 + name.length + body.length;
    }
    const centralSize = central.reduce((sum, part) => sum + part.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 101010256, true);
    end.setUint16(8, entries.length, true);
    end.setUint16(10, entries.length, true);
    end.setUint32(12, centralSize, true);
    end.setUint32(16, offset, true);
    const all = [...parts, ...central, new Uint8Array(end.buffer)];
    const out = new Uint8Array(all.reduce((sum, part) => sum + part.length, 0));
    let position = 0;
    for (const part of all) {
      out.set(part, position);
      position += part.length;
    }
    return out;
  }

  // Scribd-Download/engines/studocu/lib/docx.js
  var PX_TO_EMU = 9525;
  var MIN_MARGIN_PX = 0.15 * 96;
  var DEFAULT_WIDTH_PX = 8.5 * 96;
  var DEFAULT_HEIGHT_PX = 11 * 96;
  var BULLET_GLYPHS = /* @__PURE__ */ new Set(["\u2022", "\u25CF", "\u25AA", "\u25A0", "\u25E6", "\xB7", "\u2023", "\u2043"]);
  var DOT_LEADER = /[ \t]*(?:\.[ ]?){4,}[ \t]*|[ \t]*…{2,}[ \t]*/;
  var NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  var clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  var twips = (px) => Math.round(px * 15);
  var emu = (px) => Math.round(px * PX_TO_EMU);
  function escapeXml(text) {
    return String(text ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function imageType(data) {
    if (!data || data.length < 4) return null;
    if (data[0] === 137 && data[1] === 80 && data[2] === 78 && data[3] === 71) return "png";
    if (data[0] === 255 && data[1] === 216 && data[2] === 255) return "jpeg";
    if (data[0] === 71 && data[1] === 73 && data[2] === 70) return "gif";
    return null;
  }
  function textXml(text) {
    return text.split(/(\t|\n)/).map((part) => {
      if (part === "	") return "<w:tab/>";
      if (part === "\n") return "<w:br/>";
      return part ? `<w:t xml:space="preserve">${escapeXml(part)}</w:t>` : "";
    }).join("");
  }
  function srcRect(crop) {
    if (!crop) return "";
    const sides = [
      ["l", crop.left],
      ["t", crop.top],
      ["r", crop.right],
      ["b", crop.bottom]
    ].map(([name, value]) => [name, Math.round(clamp(Number(value) || 0, 0, 1) * 1e5)]).filter(([, value]) => value > 0);
    return sides.length ? `<a:srcRect ${sides.map(([name, value]) => `${name}="${value}"`).join(" ")}/>` : "";
  }
  function graphicXml(media, widthEmu, heightEmu, crop) {
    return `<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="${media.file}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${media.rId}"/>${srcRect(crop)}<a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${widthEmu}" cy="${heightEmu}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>`;
  }
  var Paragraph = class {
    constructor() {
      this.tabs = [];
      this.spacing = "";
      this.ind = "";
      this.jc = "";
      this.sectPr = "";
      this.runs = [];
    }
    xml() {
      const tabs = this.tabs.length ? `<w:tabs>${[...this.tabs].sort((a2, b2) => a2.pos - b2.pos).map((tab) => tab.xml).join("")}</w:tabs>` : "";
      return `<w:p><w:pPr>${tabs}${this.spacing}${this.ind}${this.jc}${this.sectPr}</w:pPr>${this.runs.join("")}</w:p>`;
    }
  };
  async function buildDocx(pages, { loadImage } = {}) {
    let failedImages = 0;
    let drawingId = 0;
    let zOrder = 0;
    const imageCache = /* @__PURE__ */ new Map();
    const media = /* @__PURE__ */ new Map();
    const footers = [];
    async function getImage(block) {
      const key = `${block.src}
${JSON.stringify(block.crop || null)}`;
      if (!imageCache.has(key)) {
        let value = null;
        try {
          if (loadImage) {
            const result = await loadImage(block.src, block.crop || null);
            const type = imageType(result?.data);
            if (type) value = { data: result.data, crop: result.crop || null, type };
          }
        } catch {
          value = null;
        }
        imageCache.set(key, value);
      }
      const image = imageCache.get(key);
      if (!image) return null;
      if (!media.has(key)) {
        const number = media.size + 1;
        media.set(key, {
          rId: `rIdImg${number}`,
          file: `image${number}.${image.type === "jpeg" ? "jpeg" : image.type}`,
          data: image.data,
          type: image.type
        });
      }
      return { ...image, media: media.get(key) };
    }
    function inlineRun(image, widthPx, heightPx) {
      drawingId += 1;
      const cx = emu(widthPx);
      const cy = emu(heightPx);
      return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="${drawingId}" name="Picture ${drawingId}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>${graphicXml(image.media, cx, cy, image.crop)}</wp:inline></w:drawing></w:r>`;
    }
    function anchorRun(image, block, offsetY) {
      drawingId += 1;
      zOrder += 1;
      const cx = emu(block.w);
      const cy = emu(block.h);
      return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${zOrder}" behindDoc="1" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>${Math.trunc(block.x * PX_TO_EMU)}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="paragraph"><wp:posOffset>${Math.trunc(offsetY * PX_TO_EMU)}</wp:posOffset></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="${drawingId}" name="Picture ${drawingId}"/><wp:cNvGraphicFramePr/>${graphicXml(image.media, cx, cy, image.crop)}</wp:anchor></w:drawing></w:r>`;
    }
    async function addImageParagraph(container, block, gap, area) {
      const image = await getImage(block);
      if (!image) {
        failedImages += 1;
        return null;
      }
      const scale = Math.min(1, area.contentWidth / block.w);
      const width = block.w * scale;
      const height = block.h * scale;
      const paragraph = new Paragraph();
      paragraph.spacing = `<w:spacing w:before="${twips(Math.min(gap, area.pageHeight))}" w:after="0" w:line="240" w:lineRule="auto"/>`;
      const indent = clamp(block.x - area.left, 0, area.contentWidth * 0.8);
      if (indent + width <= area.contentWidth && indent > 0) paragraph.ind = `<w:ind w:left="${twips(indent)}"/>`;
      paragraph.runs.push(inlineRun(image, width, height));
      container.push(paragraph);
      return { paragraph, height };
    }
    function addTextParagraph(container, block, gap, area) {
      const size = block.size;
      const lineCount = block.line_count || 1;
      let lineHeight = size * 1.2;
      if (lineCount > 1) {
        const pitch = (block.y_end - size - block.y) / (lineCount - 1);
        if (pitch >= size && pitch <= 3 * size) lineHeight = pitch;
      }
      lineHeight = Math.max(lineHeight, size * 1.05);
      const paragraph = new Paragraph();
      paragraph.spacing = `<w:spacing w:before="${twips(Math.min(gap, area.pageHeight))}" w:after="0" w:line="${twips(lineHeight)}" w:lineRule="exact"/>`;
      const { left, contentWidth, rightEdge } = area;
      const indent = clamp(block.x - left, 0, contentWidth * 0.8);
      if (block.centered) {
        paragraph.jc = '<w:jc w:val="center"/>';
      } else {
        const attributes = [];
        const wrapIndent = clamp((block.x_wrap ?? block.x) - left, 0, contentWidth * 0.8);
        if (wrapIndent > 0.5) attributes.push(`w:left="${twips(wrapIndent)}"`);
        const first = indent - wrapIndent;
        if (Math.abs(first) > 0.5) {
          attributes.push(first < 0 ? `w:hanging="${twips(-first)}"` : `w:firstLine="${twips(first)}"`);
        }
        if (lineCount > 1) {
          const rightIndent = left + contentWidth - (block.x_end + area.slack);
          if (rightIndent > size) attributes.push(`w:right="${twips(rightIndent)}"`);
        }
        if (attributes.length) paragraph.ind = `<w:ind ${attributes.join(" ")}/>`;
      }
      const tabStops = block.tab_stops || [];
      tabStops.forEach((tabX, index) => {
        if (index === tabStops.length - 1 && block.x_end >= rightEdge - 2 * size) {
          const pos = twips(Math.min(rightEdge - left, contentWidth));
          paragraph.tabs.push({ pos, xml: `<w:tab w:val="right" w:pos="${pos}"/>` });
        } else {
          const pos = twips(clamp(tabX - left, 0, contentWidth));
          paragraph.tabs.push({ pos, xml: `<w:tab w:val="left" w:pos="${pos}"/>` });
        }
      });
      const segments = block.segments.map((segment) => ({ ...segment }));
      const fullText = segments.map((segment) => segment.text).join("");
      const leader = fullText.match(DOT_LEADER);
      let characterScale = null;
      if (block.width_ratio && !tabStops.length && !leader) {
        const scale = 100 * block.width_ratio;
        if (scale <= 97) characterScale = Math.round(clamp(scale, 50, 100));
      }
      if (leader && fullText.slice(leader.index + leader[0].length).trim() && fullText.slice(0, leader.index).trim()) {
        for (const segment of segments) {
          if (DOT_LEADER.test(segment.text)) {
            segment.text = segment.text.replace(DOT_LEADER, "	").replace(/\t\s*\t/g, "	");
            break;
          }
        }
        const pos = twips(Math.min(rightEdge - left, contentWidth));
        paragraph.tabs.push({ pos, xml: `<w:tab w:val="right" w:leader="dot" w:pos="${pos}"/>` });
      }
      for (const segment of segments) {
        const [fontName, styleSize, color, bold, italic, spacing] = segment.style;
        const isBullet = BULLET_GLYPHS.has(segment.text.trim());
        const fontSize = isBullet ? Math.max(styleSize, size * 0.8) : styleSize;
        let rPr = "";
        if (fontName) {
          const font = escapeXml(fontName);
          rPr += `<w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:eastAsia="${font}" w:cs="${font}"/>`;
        }
        if (bold) rPr += "<w:b/>";
        if (italic) rPr += "<w:i/>";
        if (color) rPr += `<w:color w:val="${color}"/>`;
        if (spacing) rPr += `<w:spacing w:val="${Math.round(spacing * 0.75 * 20)}"/>`;
        if (characterScale && !isBullet && !spacing) rPr += `<w:w w:val="${characterScale}"/>`;
        if (fontSize) {
          const halfPoints = Math.round(clamp(fontSize * 0.75, 1, 400) * 2);
          rPr += `<w:sz w:val="${halfPoints}"/><w:szCs w:val="${halfPoints}"/>`;
        }
        paragraph.runs.push(`<w:r>${rPr ? `<w:rPr>${rPr}</w:rPr>` : ""}${textXml(segment.text)}</w:r>`);
      }
      container.push(paragraph);
      return { paragraph, height: lineCount * lineHeight };
    }
    async function writeBlocks(container, blocks, top, area) {
      let cursor = top;
      const written = [];
      for (const block of blocks) {
        const gap = Math.max(0, block.y - cursor);
        const result = block.type === "image" ? await addImageParagraph(container, block, gap, area) : addTextParagraph(container, block, gap, area);
        if (!result) continue;
        written.push({ paragraph: result.paragraph, y: block.y, gap, block });
        cursor = Math.max(cursor, block.y) + result.height;
      }
      return written;
    }
    const pageBlocks = pages.map(layoutPage);
    const footerTexts = findRepeatingFooters(pages, pageBlocks);
    const body = [];
    let sectionXml = "";
    for (let pageIndex = 0; pageIndex < pages.length; pageIndex++) {
      const page = pages[pageIndex];
      const widthPx = Number(page.width) || DEFAULT_WIDTH_PX;
      const heightPx = Number(page.height) || DEFAULT_HEIGHT_PX;
      const blocks = pageBlocks[pageIndex];
      const flow = blocks.filter((block) => !block.behind);
      const footerBlocks = [];
      for (let i2 = flow.length - 1; i2 >= 0; i2--) {
        const block = flow[i2];
        if (block.type === "paragraph" && footerTexts.has(footerKey(block))) footerBlocks.unshift(block);
        else break;
      }
      const content = flow.slice(0, flow.length - footerBlocks.length);
      const leftEdge = flow.length ? Math.min(...flow.map((block) => block.x)) : 48;
      const rightEdge = flow.length ? Math.max(...flow.map((block) => block.type === "paragraph" ? block.x_end : block.x + block.w)) : widthPx - 48;
      const topEdge = content.length ? Math.min(...content.map((block) => block.y)) : 48;
      const slack = 0.02 * widthPx;
      const leftMargin = clamp(leftEdge, MIN_MARGIN_PX, widthPx * 0.4);
      const rightMargin = clamp(widthPx - rightEdge - slack, MIN_MARGIN_PX, widthPx * 0.4);
      const topMargin = clamp(topEdge, MIN_MARGIN_PX, heightPx * 0.4);
      let bottomMargin = MIN_MARGIN_PX;
      if (footerBlocks.length) bottomMargin = clamp(heightPx - footerBlocks[0].y, MIN_MARGIN_PX, heightPx * 0.4);
      const contentWidth = Math.max(96, widthPx - leftMargin - rightMargin);
      const area = { left: leftMargin, contentWidth, rightEdge, pageHeight: heightPx, slack };
      const footer = [];
      let footerDistance = MIN_MARGIN_PX / 2;
      if (footerBlocks.length) {
        const footerTop = footerBlocks[0].y;
        const footerBottom = Math.max(...footerBlocks.map((block) => block.y_end ?? block.y + (block.h || 0)));
        footerDistance = clamp(heightPx - footerBottom - 4, 0, bottomMargin);
        await writeBlocks(footer, footerBlocks, footerTop, area);
      }
      footers.push(footer);
      let written = await writeBlocks(body, content, topMargin, area);
      if (!written.length) {
        const empty = new Paragraph();
        body.push(empty);
        written = [{ paragraph: empty, y: topMargin, gap: 0, block: null }];
      }
      for (const block of blocks) {
        if (!block.behind) continue;
        const image = await getImage(block);
        if (!image) {
          failedImages += 1;
          continue;
        }
        const above = written.filter((entry2) => entry2.y <= block.y + 2);
        const entry = above.length ? above[above.length - 1] : written[0];
        let offset = block.y - entry.y + entry.gap;
        if (entry.block && entry.block.type === "paragraph" && block.h <= 6) {
          const belowText = block.y - entry.block.y_end;
          if (belowText >= 0 && belowText <= 0.6 * entry.block.size) offset += 0.15 * entry.block.size;
        }
        entry.paragraph.runs.push(anchorRun(image, block, offset));
      }
      const width = twips(widthPx);
      const height = twips(heightPx);
      sectionXml = `<w:sectPr><w:footerReference w:type="default" r:id="rIdFooter${pageIndex + 1}"/><w:pgSz w:w="${width}" w:h="${height}"${width > height ? ' w:orient="landscape"' : ""}/><w:pgMar w:top="${twips(topMargin)}" w:right="${twips(rightMargin)}" w:bottom="${twips(bottomMargin)}" w:left="${twips(leftMargin)}" w:header="${twips(MIN_MARGIN_PX)}" w:footer="${twips(footerDistance)}" w:gutter="0"/></w:sectPr>`;
      if (pageIndex < pages.length - 1) body[body.length - 1].sectPr = sectionXml;
    }
    if (!pages.length) {
      sectionXml = `<w:sectPr><w:pgSz w:w="${twips(DEFAULT_WIDTH_PX)}" w:h="${twips(DEFAULT_HEIGHT_PX)}"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr>`;
      body.push(new Paragraph());
    }
    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document ${NS}><w:body>${body.map((paragraph) => paragraph.xml()).join("")}${sectionXml}</w:body></w:document>`;
    const entries = [];
    const imageTypes = new Set([...media.values()].map((item) => item.type));
    entries.push({
      name: "[Content_Types].xml",
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' + [...imageTypes].map((type) => `<Default Extension="${type}" ContentType="image/${type}"/>`).join("") + '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>' + footers.map(
        (_2, index) => `<Override PartName="/word/footer${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>`
      ).join("") + "</Types>"
    });
    entries.push({
      name: "_rels/.rels",
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'
    });
    entries.push({ name: "word/document.xml", data: documentXml });
    entries.push({
      name: "word/styles.xml",
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>'
    });
    entries.push({
      name: "word/settings.xml",
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:defaultTabStop w:val="720"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>'
    });
    const footerRels = [];
    footers.forEach((footer, index) => {
      const name = `footer${index + 1}.xml`;
      const paragraphs = footer.length ? footer.map((paragraph) => paragraph.xml()).join("") : "<w:p/>";
      entries.push({
        name: `word/${name}`,
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr ${NS}>${paragraphs}</w:ftr>`
      });
      footerRels.push(
        `<Relationship Id="rIdFooter${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="${name}"/>`
      );
    });
    entries.push({
      name: "word/_rels/document.xml.rels",
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdSettings" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>' + footerRels.join("") + [...media.values()].map(
        (item) => `<Relationship Id="${item.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${item.file}"/>`
      ).join("") + "</Relationships>"
    });
    for (const item of media.values()) entries.push({ name: `word/media/${item.file}`, data: item.data, store: true });
    return { bytes: await createZip(entries), failedImages };
  }

  // Scribd-Download/engines/studocu/vendor/pdf-lib.esm.min.js
  var t = function(e2, n2) {
    return (t = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(t2, e3) {
      t2.__proto__ = e3;
    } || function(t2, e3) {
      for (var n3 in e3) e3.hasOwnProperty(n3) && (t2[n3] = e3[n3]);
    })(e2, n2);
  };
  function e(e2, n2) {
    function r2() {
      this.constructor = e2;
    }
    t(e2, n2), e2.prototype = null === n2 ? Object.create(n2) : (r2.prototype = n2.prototype, new r2());
  }
  var n = function() {
    return (n = Object.assign || function(t2) {
      for (var e2, n2 = 1, r2 = arguments.length; n2 < r2; n2++) for (var i2 in e2 = arguments[n2]) Object.prototype.hasOwnProperty.call(e2, i2) && (t2[i2] = e2[i2]);
      return t2;
    }).apply(this, arguments);
  };
  function r(t2, e2, n2, r2) {
    return new (n2 || (n2 = Promise))((function(i2, o2) {
      function a2(t3) {
        try {
          h2(r2.next(t3));
        } catch (t4) {
          o2(t4);
        }
      }
      function s2(t3) {
        try {
          h2(r2.throw(t3));
        } catch (t4) {
          o2(t4);
        }
      }
      function h2(t3) {
        var e3;
        t3.done ? i2(t3.value) : (e3 = t3.value, e3 instanceof n2 ? e3 : new n2((function(t4) {
          t4(e3);
        }))).then(a2, s2);
      }
      h2((r2 = r2.apply(t2, e2 || [])).next());
    }));
  }
  function i(t2, e2) {
    var n2, r2, i2, o2, a2 = { label: 0, sent: function() {
      if (1 & i2[0]) throw i2[1];
      return i2[1];
    }, trys: [], ops: [] };
    return o2 = { next: s2(0), throw: s2(1), return: s2(2) }, "function" == typeof Symbol && (o2[Symbol.iterator] = function() {
      return this;
    }), o2;
    function s2(o3) {
      return function(s3) {
        return (function(o4) {
          if (n2) throw new TypeError("Generator is already executing.");
          for (; a2; ) try {
            if (n2 = 1, r2 && (i2 = 2 & o4[0] ? r2.return : o4[0] ? r2.throw || ((i2 = r2.return) && i2.call(r2), 0) : r2.next) && !(i2 = i2.call(r2, o4[1])).done) return i2;
            switch (r2 = 0, i2 && (o4 = [2 & o4[0], i2.value]), o4[0]) {
              case 0:
              case 1:
                i2 = o4;
                break;
              case 4:
                return a2.label++, { value: o4[1], done: false };
              case 5:
                a2.label++, r2 = o4[1], o4 = [0];
                continue;
              case 7:
                o4 = a2.ops.pop(), a2.trys.pop();
                continue;
              default:
                if (!(i2 = a2.trys, (i2 = i2.length > 0 && i2[i2.length - 1]) || 6 !== o4[0] && 2 !== o4[0])) {
                  a2 = 0;
                  continue;
                }
                if (3 === o4[0] && (!i2 || o4[1] > i2[0] && o4[1] < i2[3])) {
                  a2.label = o4[1];
                  break;
                }
                if (6 === o4[0] && a2.label < i2[1]) {
                  a2.label = i2[1], i2 = o4;
                  break;
                }
                if (i2 && a2.label < i2[2]) {
                  a2.label = i2[2], a2.ops.push(o4);
                  break;
                }
                i2[2] && a2.ops.pop(), a2.trys.pop();
                continue;
            }
            o4 = e2.call(t2, a2);
          } catch (t3) {
            o4 = [6, t3], r2 = 0;
          } finally {
            n2 = i2 = 0;
          }
          if (5 & o4[0]) throw o4[1];
          return { value: o4[0] ? o4[1] : void 0, done: true };
        })([o3, s3]);
      };
    }
  }
  function o() {
    for (var t2 = 0, e2 = 0, n2 = arguments.length; e2 < n2; e2++) t2 += arguments[e2].length;
    var r2 = Array(t2), i2 = 0;
    for (e2 = 0; e2 < n2; e2++) for (var o2 = arguments[e2], a2 = 0, s2 = o2.length; a2 < s2; a2++, i2++) r2[i2] = o2[a2];
    return r2;
  }
  for (a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", s = new Uint8Array(256), h = 0; h < a.length; h++) s[a.charCodeAt(h)] = h;
  var a;
  var s;
  var h;
  var l;
  var u = function(t2) {
    for (var e2 = "", n2 = t2.length, r2 = 0; r2 < n2; r2 += 3) e2 += a[t2[r2] >> 2], e2 += a[(3 & t2[r2]) << 4 | t2[r2 + 1] >> 4], e2 += a[(15 & t2[r2 + 1]) << 2 | t2[r2 + 2] >> 6], e2 += a[63 & t2[r2 + 2]];
    return n2 % 3 == 2 ? e2 = e2.substring(0, e2.length - 1) + "=" : n2 % 3 == 1 && (e2 = e2.substring(0, e2.length - 2) + "=="), e2;
  };
  var c = function(t2) {
    var e2, n2, r2, i2, o2, a2 = 0.75 * t2.length, h2 = t2.length, l2 = 0;
    "=" === t2[t2.length - 1] && (a2--, "=" === t2[t2.length - 2] && a2--);
    var u2 = new Uint8Array(a2);
    for (e2 = 0; e2 < h2; e2 += 4) n2 = s[t2.charCodeAt(e2)], r2 = s[t2.charCodeAt(e2 + 1)], i2 = s[t2.charCodeAt(e2 + 2)], o2 = s[t2.charCodeAt(e2 + 3)], u2[l2++] = n2 << 2 | r2 >> 4, u2[l2++] = (15 & r2) << 4 | i2 >> 2, u2[l2++] = (3 & i2) << 6 | 63 & o2;
    return u2;
  };
  var d = /^(data)?:?([\w\/\+]+)?;?(charset=[\w-]+|base64)?.*,/i;
  var f = function(t2) {
    var e2 = t2.trim(), n2 = e2.substring(0, 100).match(d);
    if (!n2) return c(e2);
    var r2 = n2[0], i2 = e2.substring(r2.length);
    return c(i2);
  };
  var p = function(t2) {
    return t2.charCodeAt(0);
  };
  var g = function(t2) {
    return t2.codePointAt(0);
  };
  var v = function(t2, e2) {
    return w(t2.toString(16), e2, "0").toUpperCase();
  };
  var y = function(t2) {
    return v(t2, 2);
  };
  var m = function(t2) {
    return String.fromCharCode(t2);
  };
  var b = function(t2) {
    return m(parseInt(t2, 16));
  };
  var w = function(t2, e2, n2) {
    for (var r2 = "", i2 = 0, o2 = e2 - t2.length; i2 < o2; i2++) r2 += n2;
    return r2 + t2;
  };
  var x = function(t2, e2, n2) {
    for (var r2 = t2.length, i2 = 0; i2 < r2; i2++) e2[n2++] = t2.charCodeAt(i2);
    return r2;
  };
  var S = function(t2) {
    return t2.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  };
  var F = function(t2) {
    return t2.replace(/\t|\u0085|\u2028|\u2029/g, "    ").replace(/[\b\v]/g, "");
  };
  var C = ["\\n", "\\f", "\\r", "\\u000B"];
  var z = function(t2) {
    return /^[\n\f\r\u000B]$/.test(t2);
  };
  var T = function(t2) {
    return t2.split(/[\n\f\r\u000B]/);
  };
  var O = function(t2) {
    return t2.replace(/[\n\f\r\u000B]/g, " ");
  };
  var R = function(t2, e2) {
    var n2, r2 = t2.charCodeAt(e2), i2 = e2 + 1, o2 = 1;
    return r2 >= 55296 && r2 <= 56319 && t2.length > i2 && (n2 = t2.charCodeAt(i2)) >= 56320 && n2 <= 57343 && (o2 = 2), [t2.slice(e2, e2 + o2), o2];
  };
  var B = function(t2) {
    for (var e2 = [], n2 = 0, r2 = t2.length; n2 < r2; ) {
      var i2 = R(t2, n2), o2 = i2[0], a2 = i2[1];
      e2.push(o2), n2 += a2;
    }
    return e2;
  };
  var N = function(t2, e2, n2, r2) {
    for (var i2 = (function(t3) {
      for (var e3 = C.join("|"), n3 = ["$"], r3 = 0, i3 = t3.length; r3 < i3; r3++) {
        var o3 = t3[r3];
        if (z(o3)) throw new TypeError("`wordBreak` must not include " + e3);
        n3.push("" === o3 ? "." : S(o3));
      }
      var a3 = n3.join("|");
      return new RegExp("(" + e3 + ")|((.*?)(" + a3 + "))", "gm");
    })(e2), o2 = F(t2).match(i2), a2 = "", s2 = 0, h2 = [], l2 = function() {
      "" !== a2 && h2.push(a2), a2 = "", s2 = 0;
    }, u2 = 0, c2 = o2.length; u2 < c2; u2++) {
      var d2 = o2[u2];
      if (z(d2)) l2();
      else {
        var f2 = r2(d2);
        s2 + f2 > n2 && l2(), a2 += d2, s2 += f2;
      }
    }
    return l2(), h2;
  };
  var P = /^D:(\d\d\d\d)(\d\d)?(\d\d)?(\d\d)?(\d\d)?(\d\d)?([+\-Z])?(\d\d)?'?(\d\d)?'?$/;
  var D = function(t2) {
    var e2 = t2.match(P);
    if (e2) {
      var n2 = e2[1], r2 = e2[2], i2 = void 0 === r2 ? "01" : r2, o2 = e2[3], a2 = void 0 === o2 ? "01" : o2, s2 = e2[4], h2 = void 0 === s2 ? "00" : s2, l2 = e2[5], u2 = void 0 === l2 ? "00" : l2, c2 = e2[6], d2 = void 0 === c2 ? "00" : c2, f2 = e2[7], p2 = void 0 === f2 ? "Z" : f2, g2 = e2[8], v2 = void 0 === g2 ? "00" : g2, y2 = e2[9];
      return /* @__PURE__ */ new Date(n2 + "-" + i2 + "-" + a2 + "T" + h2 + ":" + u2 + ":" + d2 + ("Z" === p2 ? "Z" : "" + p2 + v2 + ":" + (void 0 === y2 ? "00" : y2)));
    }
  };
  var j = function(t2, e2) {
    for (var n2, r2, i2 = 0; i2 < t2.length; ) {
      var o2 = t2.substring(i2).match(e2);
      if (!o2) return { match: r2, pos: i2 };
      r2 = o2, i2 += (null !== (n2 = o2.index) && void 0 !== n2 ? n2 : 0) + o2[0].length;
    }
    return { match: r2, pos: i2 };
  };
  var E = function(t2) {
    return t2[t2.length - 1];
  };
  var I = function(t2) {
    if (t2 instanceof Uint8Array) return t2;
    for (var e2 = t2.length, n2 = new Uint8Array(e2), r2 = 0; r2 < e2; r2++) n2[r2] = t2.charCodeAt(r2);
    return n2;
  };
  var M = function() {
    for (var t2 = [], e2 = 0; e2 < arguments.length; e2++) t2[e2] = arguments[e2];
    for (var n2 = t2.length, r2 = [], i2 = 0; i2 < n2; i2++) {
      var o2 = t2[i2];
      r2[i2] = o2 instanceof Uint8Array ? o2 : I(o2);
    }
    var a2 = 0;
    for (i2 = 0; i2 < n2; i2++) a2 += t2[i2].length;
    for (var s2 = new Uint8Array(a2), h2 = 0, l2 = 0; l2 < n2; l2++) for (var u2 = r2[l2], c2 = 0, d2 = u2.length; c2 < d2; c2++) s2[h2++] = u2[c2];
    return s2;
  };
  var U = function(t2) {
    for (var e2 = 0, n2 = 0, r2 = t2.length; n2 < r2; n2++) e2 += t2[n2].length;
    var i2 = new Uint8Array(e2), o2 = 0;
    for (n2 = 0, r2 = t2.length; n2 < r2; n2++) {
      var a2 = t2[n2];
      i2.set(a2, o2), o2 += a2.length;
    }
    return i2;
  };
  var V = function(t2) {
    for (var e2 = "", n2 = 0, r2 = t2.length; n2 < r2; n2++) e2 += m(t2[n2]);
    return e2;
  };
  var W = function(t2, e2) {
    return t2.id - e2.id;
  };
  var q = function(t2, e2) {
    for (var n2 = [], r2 = 0, i2 = t2.length; r2 < i2; r2++) {
      var o2 = t2[r2], a2 = t2[r2 - 1];
      0 !== r2 && e2(o2) === e2(a2) || n2.push(o2);
    }
    return n2;
  };
  var K = function(t2) {
    for (var e2 = t2.length, n2 = 0, r2 = Math.floor(e2 / 2); n2 < r2; n2++) {
      var i2 = n2, o2 = e2 - n2 - 1, a2 = t2[n2];
      t2[i2] = t2[o2], t2[o2] = a2;
    }
    return t2;
  };
  var L = function(t2) {
    for (var e2 = 0, n2 = 0, r2 = t2.length; n2 < r2; n2++) e2 += t2[n2];
    return e2;
  };
  var G = function(t2, e2) {
    for (var n2 = new Array(e2 - t2), r2 = 0, i2 = n2.length; r2 < i2; r2++) n2[r2] = t2 + r2;
    return n2;
  };
  var H = function(t2, e2) {
    for (var n2 = new Array(e2.length), r2 = 0, i2 = e2.length; r2 < i2; r2++) n2[r2] = t2[e2[r2]];
    return n2;
  };
  var _ = function(t2) {
    return t2 instanceof Uint8Array || t2 instanceof ArrayBuffer || "string" == typeof t2;
  };
  var X = function(t2) {
    if ("string" == typeof t2) return f(t2);
    if (t2 instanceof ArrayBuffer) return new Uint8Array(t2);
    if (t2 instanceof Uint8Array) return t2;
    throw new TypeError("`input` must be one of `string | ArrayBuffer | Uint8Array`");
  };
  var Z = function() {
    return new Promise((function(t2) {
      setTimeout((function() {
        return t2();
      }), 0);
    }));
  };
  var J = function(t2, e2) {
    void 0 === e2 && (e2 = true);
    var n2 = [];
    e2 && n2.push(65279);
    for (var r2 = 0, i2 = t2.length; r2 < i2; ) {
      var o2 = t2.codePointAt(r2);
      if (o2 < 65536) n2.push(o2), r2 += 1;
      else {
        if (!(o2 < 1114112)) throw new Error("Invalid code point: 0x" + y(o2));
        n2.push(tt(o2), et(o2)), r2 += 2;
      }
    }
    return new Uint16Array(n2);
  };
  var Q = function(t2) {
    return t2 >= 0 && t2 <= 65535;
  };
  var $ = function(t2) {
    return t2 >= 65536 && t2 <= 1114111;
  };
  var tt = function(t2) {
    return Math.floor((t2 - 65536) / 1024) + 55296;
  };
  var et = function(t2) {
    return (t2 - 65536) % 1024 + 56320;
  };
  !(function(t2) {
    t2.BigEndian = "BigEndian", t2.LittleEndian = "LittleEndian";
  })(l || (l = {}));
  var nt = "\uFFFD".codePointAt(0);
  var rt = function(t2, e2) {
    if (void 0 === e2 && (e2 = true), t2.length <= 1) return String.fromCodePoint(nt);
    for (var n2 = e2 ? st(t2) : l.BigEndian, r2 = e2 ? 2 : 0, i2 = []; t2.length - r2 >= 2; ) {
      var o2 = at(t2[r2++], t2[r2++], n2);
      if (it(o2)) if (t2.length - r2 < 2) i2.push(nt);
      else {
        var a2 = at(t2[r2++], t2[r2++], n2);
        ot(a2) ? i2.push(o2, a2) : i2.push(nt);
      }
      else ot(o2) ? (r2 += 2, i2.push(nt)) : i2.push(o2);
    }
    return r2 < t2.length && i2.push(nt), String.fromCodePoint.apply(String, i2);
  };
  var it = function(t2) {
    return t2 >= 55296 && t2 <= 56319;
  };
  var ot = function(t2) {
    return t2 >= 56320 && t2 <= 57343;
  };
  var at = function(t2, e2, n2) {
    if (n2 === l.LittleEndian) return e2 << 8 | t2;
    if (n2 === l.BigEndian) return t2 << 8 | e2;
    throw new Error("Invalid byteOrder: " + n2);
  };
  var st = function(t2) {
    return ht(t2) ? l.BigEndian : lt(t2) ? l.LittleEndian : l.BigEndian;
  };
  var ht = function(t2) {
    return 254 === t2[0] && 255 === t2[1];
  };
  var lt = function(t2) {
    return 255 === t2[0] && 254 === t2[1];
  };
  var ut = function(t2) {
    return ht(t2) || lt(t2);
  };
  var ct = function(t2) {
    var e2, n2 = String(t2);
    if (Math.abs(t2) < 1) {
      if (e2 = parseInt(t2.toString().split("e-")[1])) {
        var r2 = t2 < 0;
        r2 && (t2 *= -1), t2 *= Math.pow(10, e2 - 1), n2 = "0." + new Array(e2).join("0") + t2.toString().substring(2), r2 && (n2 = "-" + n2);
      }
    } else (e2 = parseInt(t2.toString().split("+")[1])) > 20 && (e2 -= 20, n2 = (t2 /= Math.pow(10, e2)).toString() + new Array(e2 + 1).join("0"));
    return n2;
  };
  var dt = function(t2) {
    return Math.ceil(t2.toString(2).length / 8);
  };
  var ft = function(t2) {
    for (var e2 = new Uint8Array(dt(t2)), n2 = 1; n2 <= e2.length; n2++) e2[n2 - 1] = t2 >> 8 * (e2.length - n2);
    return e2;
  };
  var pt = function(t2) {
    throw new Error(t2);
  };
  function gt(t2, e2, n2) {
    return t2(n2 = { path: e2, exports: {}, require: function(t3, e3) {
      return (function() {
        throw new Error("Dynamic requires are not currently supported by @rollup/plugin-commonjs");
      })(null == e3 && n2.path);
    } }, n2.exports), n2.exports;
  }
  var vt = gt((function(t2, e2) {
    var n2 = "undefined" != typeof Uint8Array && "undefined" != typeof Uint16Array && "undefined" != typeof Int32Array;
    function r2(t3, e3) {
      return Object.prototype.hasOwnProperty.call(t3, e3);
    }
    e2.assign = function(t3) {
      for (var e3 = Array.prototype.slice.call(arguments, 1); e3.length; ) {
        var n3 = e3.shift();
        if (n3) {
          if ("object" != typeof n3) throw new TypeError(n3 + "must be non-object");
          for (var i3 in n3) r2(n3, i3) && (t3[i3] = n3[i3]);
        }
      }
      return t3;
    }, e2.shrinkBuf = function(t3, e3) {
      return t3.length === e3 ? t3 : t3.subarray ? t3.subarray(0, e3) : (t3.length = e3, t3);
    };
    var i2 = { arraySet: function(t3, e3, n3, r3, i3) {
      if (e3.subarray && t3.subarray) t3.set(e3.subarray(n3, n3 + r3), i3);
      else for (var o3 = 0; o3 < r3; o3++) t3[i3 + o3] = e3[n3 + o3];
    }, flattenChunks: function(t3) {
      var e3, n3, r3, i3, o3, a2;
      for (r3 = 0, e3 = 0, n3 = t3.length; e3 < n3; e3++) r3 += t3[e3].length;
      for (a2 = new Uint8Array(r3), i3 = 0, e3 = 0, n3 = t3.length; e3 < n3; e3++) o3 = t3[e3], a2.set(o3, i3), i3 += o3.length;
      return a2;
    } }, o2 = { arraySet: function(t3, e3, n3, r3, i3) {
      for (var o3 = 0; o3 < r3; o3++) t3[i3 + o3] = e3[n3 + o3];
    }, flattenChunks: function(t3) {
      return [].concat.apply([], t3);
    } };
    e2.setTyped = function(t3) {
      t3 ? (e2.Buf8 = Uint8Array, e2.Buf16 = Uint16Array, e2.Buf32 = Int32Array, e2.assign(e2, i2)) : (e2.Buf8 = Array, e2.Buf16 = Array, e2.Buf32 = Array, e2.assign(e2, o2));
    }, e2.setTyped(n2);
  }));
  function yt(t2) {
    for (var e2 = t2.length; --e2 >= 0; ) t2[e2] = 0;
  }
  var mt = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  var bt = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  var wt = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 7];
  var xt = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  var kt = new Array(576);
  yt(kt);
  var St = new Array(60);
  yt(St);
  var Ft = new Array(512);
  yt(Ft);
  var Ct = new Array(256);
  yt(Ct);
  var At = new Array(29);
  yt(At);
  var zt;
  var Tt;
  var Ot;
  var Rt = new Array(30);
  function Bt(t2, e2, n2, r2, i2) {
    this.static_tree = t2, this.extra_bits = e2, this.extra_base = n2, this.elems = r2, this.max_length = i2, this.has_stree = t2 && t2.length;
  }
  function Nt(t2, e2) {
    this.dyn_tree = t2, this.max_code = 0, this.stat_desc = e2;
  }
  function Pt(t2) {
    return t2 < 256 ? Ft[t2] : Ft[256 + (t2 >>> 7)];
  }
  function Dt(t2, e2) {
    t2.pending_buf[t2.pending++] = 255 & e2, t2.pending_buf[t2.pending++] = e2 >>> 8 & 255;
  }
  function jt(t2, e2, n2) {
    t2.bi_valid > 16 - n2 ? (t2.bi_buf |= e2 << t2.bi_valid & 65535, Dt(t2, t2.bi_buf), t2.bi_buf = e2 >> 16 - t2.bi_valid, t2.bi_valid += n2 - 16) : (t2.bi_buf |= e2 << t2.bi_valid & 65535, t2.bi_valid += n2);
  }
  function Et(t2, e2, n2) {
    jt(t2, n2[2 * e2], n2[2 * e2 + 1]);
  }
  function It(t2, e2) {
    var n2 = 0;
    do {
      n2 |= 1 & t2, t2 >>>= 1, n2 <<= 1;
    } while (--e2 > 0);
    return n2 >>> 1;
  }
  function Mt(t2, e2, n2) {
    var r2, i2, o2 = new Array(16), a2 = 0;
    for (r2 = 1; r2 <= 15; r2++) o2[r2] = a2 = a2 + n2[r2 - 1] << 1;
    for (i2 = 0; i2 <= e2; i2++) {
      var s2 = t2[2 * i2 + 1];
      0 !== s2 && (t2[2 * i2] = It(o2[s2]++, s2));
    }
  }
  function Ut(t2) {
    var e2;
    for (e2 = 0; e2 < 286; e2++) t2.dyn_ltree[2 * e2] = 0;
    for (e2 = 0; e2 < 30; e2++) t2.dyn_dtree[2 * e2] = 0;
    for (e2 = 0; e2 < 19; e2++) t2.bl_tree[2 * e2] = 0;
    t2.dyn_ltree[512] = 1, t2.opt_len = t2.static_len = 0, t2.last_lit = t2.matches = 0;
  }
  function Vt(t2) {
    t2.bi_valid > 8 ? Dt(t2, t2.bi_buf) : t2.bi_valid > 0 && (t2.pending_buf[t2.pending++] = t2.bi_buf), t2.bi_buf = 0, t2.bi_valid = 0;
  }
  function Wt(t2, e2, n2, r2) {
    var i2 = 2 * e2, o2 = 2 * n2;
    return t2[i2] < t2[o2] || t2[i2] === t2[o2] && r2[e2] <= r2[n2];
  }
  function qt(t2, e2, n2) {
    for (var r2 = t2.heap[n2], i2 = n2 << 1; i2 <= t2.heap_len && (i2 < t2.heap_len && Wt(e2, t2.heap[i2 + 1], t2.heap[i2], t2.depth) && i2++, !Wt(e2, r2, t2.heap[i2], t2.depth)); ) t2.heap[n2] = t2.heap[i2], n2 = i2, i2 <<= 1;
    t2.heap[n2] = r2;
  }
  function Kt(t2, e2, n2) {
    var r2, i2, o2, a2, s2 = 0;
    if (0 !== t2.last_lit) do {
      r2 = t2.pending_buf[t2.d_buf + 2 * s2] << 8 | t2.pending_buf[t2.d_buf + 2 * s2 + 1], i2 = t2.pending_buf[t2.l_buf + s2], s2++, 0 === r2 ? Et(t2, i2, e2) : (Et(t2, (o2 = Ct[i2]) + 256 + 1, e2), 0 !== (a2 = mt[o2]) && jt(t2, i2 -= At[o2], a2), Et(t2, o2 = Pt(--r2), n2), 0 !== (a2 = bt[o2]) && jt(t2, r2 -= Rt[o2], a2));
    } while (s2 < t2.last_lit);
    Et(t2, 256, e2);
  }
  function Lt(t2, e2) {
    var n2, r2, i2, o2 = e2.dyn_tree, a2 = e2.stat_desc.static_tree, s2 = e2.stat_desc.has_stree, h2 = e2.stat_desc.elems, l2 = -1;
    for (t2.heap_len = 0, t2.heap_max = 573, n2 = 0; n2 < h2; n2++) 0 !== o2[2 * n2] ? (t2.heap[++t2.heap_len] = l2 = n2, t2.depth[n2] = 0) : o2[2 * n2 + 1] = 0;
    for (; t2.heap_len < 2; ) o2[2 * (i2 = t2.heap[++t2.heap_len] = l2 < 2 ? ++l2 : 0)] = 1, t2.depth[i2] = 0, t2.opt_len--, s2 && (t2.static_len -= a2[2 * i2 + 1]);
    for (e2.max_code = l2, n2 = t2.heap_len >> 1; n2 >= 1; n2--) qt(t2, o2, n2);
    i2 = h2;
    do {
      n2 = t2.heap[1], t2.heap[1] = t2.heap[t2.heap_len--], qt(t2, o2, 1), r2 = t2.heap[1], t2.heap[--t2.heap_max] = n2, t2.heap[--t2.heap_max] = r2, o2[2 * i2] = o2[2 * n2] + o2[2 * r2], t2.depth[i2] = (t2.depth[n2] >= t2.depth[r2] ? t2.depth[n2] : t2.depth[r2]) + 1, o2[2 * n2 + 1] = o2[2 * r2 + 1] = i2, t2.heap[1] = i2++, qt(t2, o2, 1);
    } while (t2.heap_len >= 2);
    t2.heap[--t2.heap_max] = t2.heap[1], (function(t3, e3) {
      var n3, r3, i3, o3, a3, s3, h3 = e3.dyn_tree, l3 = e3.max_code, u2 = e3.stat_desc.static_tree, c2 = e3.stat_desc.has_stree, d2 = e3.stat_desc.extra_bits, f2 = e3.stat_desc.extra_base, p2 = e3.stat_desc.max_length, g2 = 0;
      for (o3 = 0; o3 <= 15; o3++) t3.bl_count[o3] = 0;
      for (h3[2 * t3.heap[t3.heap_max] + 1] = 0, n3 = t3.heap_max + 1; n3 < 573; n3++) (o3 = h3[2 * h3[2 * (r3 = t3.heap[n3]) + 1] + 1] + 1) > p2 && (o3 = p2, g2++), h3[2 * r3 + 1] = o3, r3 > l3 || (t3.bl_count[o3]++, a3 = 0, r3 >= f2 && (a3 = d2[r3 - f2]), s3 = h3[2 * r3], t3.opt_len += s3 * (o3 + a3), c2 && (t3.static_len += s3 * (u2[2 * r3 + 1] + a3)));
      if (0 !== g2) {
        do {
          for (o3 = p2 - 1; 0 === t3.bl_count[o3]; ) o3--;
          t3.bl_count[o3]--, t3.bl_count[o3 + 1] += 2, t3.bl_count[p2]--, g2 -= 2;
        } while (g2 > 0);
        for (o3 = p2; 0 !== o3; o3--) for (r3 = t3.bl_count[o3]; 0 !== r3; ) (i3 = t3.heap[--n3]) > l3 || (h3[2 * i3 + 1] !== o3 && (t3.opt_len += (o3 - h3[2 * i3 + 1]) * h3[2 * i3], h3[2 * i3 + 1] = o3), r3--);
      }
    })(t2, e2), Mt(o2, l2, t2.bl_count);
  }
  function Gt(t2, e2, n2) {
    var r2, i2, o2 = -1, a2 = e2[1], s2 = 0, h2 = 7, l2 = 4;
    for (0 === a2 && (h2 = 138, l2 = 3), e2[2 * (n2 + 1) + 1] = 65535, r2 = 0; r2 <= n2; r2++) i2 = a2, a2 = e2[2 * (r2 + 1) + 1], ++s2 < h2 && i2 === a2 || (s2 < l2 ? t2.bl_tree[2 * i2] += s2 : 0 !== i2 ? (i2 !== o2 && t2.bl_tree[2 * i2]++, t2.bl_tree[32]++) : s2 <= 10 ? t2.bl_tree[34]++ : t2.bl_tree[36]++, s2 = 0, o2 = i2, 0 === a2 ? (h2 = 138, l2 = 3) : i2 === a2 ? (h2 = 6, l2 = 3) : (h2 = 7, l2 = 4));
  }
  function Ht(t2, e2, n2) {
    var r2, i2, o2 = -1, a2 = e2[1], s2 = 0, h2 = 7, l2 = 4;
    for (0 === a2 && (h2 = 138, l2 = 3), r2 = 0; r2 <= n2; r2++) if (i2 = a2, a2 = e2[2 * (r2 + 1) + 1], !(++s2 < h2 && i2 === a2)) {
      if (s2 < l2) do {
        Et(t2, i2, t2.bl_tree);
      } while (0 != --s2);
      else 0 !== i2 ? (i2 !== o2 && (Et(t2, i2, t2.bl_tree), s2--), Et(t2, 16, t2.bl_tree), jt(t2, s2 - 3, 2)) : s2 <= 10 ? (Et(t2, 17, t2.bl_tree), jt(t2, s2 - 3, 3)) : (Et(t2, 18, t2.bl_tree), jt(t2, s2 - 11, 7));
      s2 = 0, o2 = i2, 0 === a2 ? (h2 = 138, l2 = 3) : i2 === a2 ? (h2 = 6, l2 = 3) : (h2 = 7, l2 = 4);
    }
  }
  yt(Rt);
  var _t = false;
  function Xt(t2, e2, n2, r2) {
    jt(t2, 0 + (r2 ? 1 : 0), 3), (function(t3, e3, n3, r3) {
      Vt(t3), r3 && (Dt(t3, n3), Dt(t3, ~n3)), vt.arraySet(t3.pending_buf, t3.window, e3, n3, t3.pending), t3.pending += n3;
    })(t2, e2, n2, true);
  }
  var Zt = { _tr_init: function(t2) {
    _t || (!(function() {
      var t3, e2, n2, r2, i2, o2 = new Array(16);
      for (n2 = 0, r2 = 0; r2 < 28; r2++) for (At[r2] = n2, t3 = 0; t3 < 1 << mt[r2]; t3++) Ct[n2++] = r2;
      for (Ct[n2 - 1] = r2, i2 = 0, r2 = 0; r2 < 16; r2++) for (Rt[r2] = i2, t3 = 0; t3 < 1 << bt[r2]; t3++) Ft[i2++] = r2;
      for (i2 >>= 7; r2 < 30; r2++) for (Rt[r2] = i2 << 7, t3 = 0; t3 < 1 << bt[r2] - 7; t3++) Ft[256 + i2++] = r2;
      for (e2 = 0; e2 <= 15; e2++) o2[e2] = 0;
      for (t3 = 0; t3 <= 143; ) kt[2 * t3 + 1] = 8, t3++, o2[8]++;
      for (; t3 <= 255; ) kt[2 * t3 + 1] = 9, t3++, o2[9]++;
      for (; t3 <= 279; ) kt[2 * t3 + 1] = 7, t3++, o2[7]++;
      for (; t3 <= 287; ) kt[2 * t3 + 1] = 8, t3++, o2[8]++;
      for (Mt(kt, 287, o2), t3 = 0; t3 < 30; t3++) St[2 * t3 + 1] = 5, St[2 * t3] = It(t3, 5);
      zt = new Bt(kt, mt, 257, 286, 15), Tt = new Bt(St, bt, 0, 30, 15), Ot = new Bt(new Array(0), wt, 0, 19, 7);
    })(), _t = true), t2.l_desc = new Nt(t2.dyn_ltree, zt), t2.d_desc = new Nt(t2.dyn_dtree, Tt), t2.bl_desc = new Nt(t2.bl_tree, Ot), t2.bi_buf = 0, t2.bi_valid = 0, Ut(t2);
  }, _tr_stored_block: Xt, _tr_flush_block: function(t2, e2, n2, r2) {
    var i2, o2, a2 = 0;
    t2.level > 0 ? (2 === t2.strm.data_type && (t2.strm.data_type = (function(t3) {
      var e3, n3 = 4093624447;
      for (e3 = 0; e3 <= 31; e3++, n3 >>>= 1) if (1 & n3 && 0 !== t3.dyn_ltree[2 * e3]) return 0;
      if (0 !== t3.dyn_ltree[18] || 0 !== t3.dyn_ltree[20] || 0 !== t3.dyn_ltree[26]) return 1;
      for (e3 = 32; e3 < 256; e3++) if (0 !== t3.dyn_ltree[2 * e3]) return 1;
      return 0;
    })(t2)), Lt(t2, t2.l_desc), Lt(t2, t2.d_desc), a2 = (function(t3) {
      var e3;
      for (Gt(t3, t3.dyn_ltree, t3.l_desc.max_code), Gt(t3, t3.dyn_dtree, t3.d_desc.max_code), Lt(t3, t3.bl_desc), e3 = 18; e3 >= 3 && 0 === t3.bl_tree[2 * xt[e3] + 1]; e3--) ;
      return t3.opt_len += 3 * (e3 + 1) + 5 + 5 + 4, e3;
    })(t2), i2 = t2.opt_len + 3 + 7 >>> 3, (o2 = t2.static_len + 3 + 7 >>> 3) <= i2 && (i2 = o2)) : i2 = o2 = n2 + 5, n2 + 4 <= i2 && -1 !== e2 ? Xt(t2, e2, n2, r2) : 4 === t2.strategy || o2 === i2 ? (jt(t2, 2 + (r2 ? 1 : 0), 3), Kt(t2, kt, St)) : (jt(t2, 4 + (r2 ? 1 : 0), 3), (function(t3, e3, n3, r3) {
      var i3;
      for (jt(t3, e3 - 257, 5), jt(t3, n3 - 1, 5), jt(t3, r3 - 4, 4), i3 = 0; i3 < r3; i3++) jt(t3, t3.bl_tree[2 * xt[i3] + 1], 3);
      Ht(t3, t3.dyn_ltree, e3 - 1), Ht(t3, t3.dyn_dtree, n3 - 1);
    })(t2, t2.l_desc.max_code + 1, t2.d_desc.max_code + 1, a2 + 1), Kt(t2, t2.dyn_ltree, t2.dyn_dtree)), Ut(t2), r2 && Vt(t2);
  }, _tr_tally: function(t2, e2, n2) {
    return t2.pending_buf[t2.d_buf + 2 * t2.last_lit] = e2 >>> 8 & 255, t2.pending_buf[t2.d_buf + 2 * t2.last_lit + 1] = 255 & e2, t2.pending_buf[t2.l_buf + t2.last_lit] = 255 & n2, t2.last_lit++, 0 === e2 ? t2.dyn_ltree[2 * n2]++ : (t2.matches++, e2--, t2.dyn_ltree[2 * (Ct[n2] + 256 + 1)]++, t2.dyn_dtree[2 * Pt(e2)]++), t2.last_lit === t2.lit_bufsize - 1;
  }, _tr_align: function(t2) {
    jt(t2, 2, 3), Et(t2, 256, kt), (function(t3) {
      16 === t3.bi_valid ? (Dt(t3, t3.bi_buf), t3.bi_buf = 0, t3.bi_valid = 0) : t3.bi_valid >= 8 && (t3.pending_buf[t3.pending++] = 255 & t3.bi_buf, t3.bi_buf >>= 8, t3.bi_valid -= 8);
    })(t2);
  } };
  var Yt = function(t2, e2, n2, r2) {
    for (var i2 = 65535 & t2 | 0, o2 = t2 >>> 16 & 65535 | 0, a2 = 0; 0 !== n2; ) {
      n2 -= a2 = n2 > 2e3 ? 2e3 : n2;
      do {
        o2 = o2 + (i2 = i2 + e2[r2++] | 0) | 0;
      } while (--a2);
      i2 %= 65521, o2 %= 65521;
    }
    return i2 | o2 << 16 | 0;
  };
  var Jt = (function() {
    for (var t2, e2 = [], n2 = 0; n2 < 256; n2++) {
      t2 = n2;
      for (var r2 = 0; r2 < 8; r2++) t2 = 1 & t2 ? 3988292384 ^ t2 >>> 1 : t2 >>> 1;
      e2[n2] = t2;
    }
    return e2;
  })();
  var Qt;
  var $t = function(t2, e2, n2, r2) {
    var i2 = Jt, o2 = r2 + n2;
    t2 ^= -1;
    for (var a2 = r2; a2 < o2; a2++) t2 = t2 >>> 8 ^ i2[255 & (t2 ^ e2[a2])];
    return -1 ^ t2;
  };
  var te = { 2: "need dictionary", 1: "stream end", 0: "", "-1": "file error", "-2": "stream error", "-3": "data error", "-4": "insufficient memory", "-5": "buffer error", "-6": "incompatible version" };
  function ee(t2, e2) {
    return t2.msg = te[e2], e2;
  }
  function ne(t2) {
    return (t2 << 1) - (t2 > 4 ? 9 : 0);
  }
  function re(t2) {
    for (var e2 = t2.length; --e2 >= 0; ) t2[e2] = 0;
  }
  function ie(t2) {
    var e2 = t2.state, n2 = e2.pending;
    n2 > t2.avail_out && (n2 = t2.avail_out), 0 !== n2 && (vt.arraySet(t2.output, e2.pending_buf, e2.pending_out, n2, t2.next_out), t2.next_out += n2, e2.pending_out += n2, t2.total_out += n2, t2.avail_out -= n2, e2.pending -= n2, 0 === e2.pending && (e2.pending_out = 0));
  }
  function oe(t2, e2) {
    Zt._tr_flush_block(t2, t2.block_start >= 0 ? t2.block_start : -1, t2.strstart - t2.block_start, e2), t2.block_start = t2.strstart, ie(t2.strm);
  }
  function ae(t2, e2) {
    t2.pending_buf[t2.pending++] = e2;
  }
  function se(t2, e2) {
    t2.pending_buf[t2.pending++] = e2 >>> 8 & 255, t2.pending_buf[t2.pending++] = 255 & e2;
  }
  function he(t2, e2, n2, r2) {
    var i2 = t2.avail_in;
    return i2 > r2 && (i2 = r2), 0 === i2 ? 0 : (t2.avail_in -= i2, vt.arraySet(e2, t2.input, t2.next_in, i2, n2), 1 === t2.state.wrap ? t2.adler = Yt(t2.adler, e2, i2, n2) : 2 === t2.state.wrap && (t2.adler = $t(t2.adler, e2, i2, n2)), t2.next_in += i2, t2.total_in += i2, i2);
  }
  function le(t2, e2) {
    var n2, r2, i2 = t2.max_chain_length, o2 = t2.strstart, a2 = t2.prev_length, s2 = t2.nice_match, h2 = t2.strstart > t2.w_size - 262 ? t2.strstart - (t2.w_size - 262) : 0, l2 = t2.window, u2 = t2.w_mask, c2 = t2.prev, d2 = t2.strstart + 258, f2 = l2[o2 + a2 - 1], p2 = l2[o2 + a2];
    t2.prev_length >= t2.good_match && (i2 >>= 2), s2 > t2.lookahead && (s2 = t2.lookahead);
    do {
      if (l2[(n2 = e2) + a2] === p2 && l2[n2 + a2 - 1] === f2 && l2[n2] === l2[o2] && l2[++n2] === l2[o2 + 1]) {
        o2 += 2, n2++;
        do {
        } while (l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && o2 < d2);
        if (r2 = 258 - (d2 - o2), o2 = d2 - 258, r2 > a2) {
          if (t2.match_start = e2, a2 = r2, r2 >= s2) break;
          f2 = l2[o2 + a2 - 1], p2 = l2[o2 + a2];
        }
      }
    } while ((e2 = c2[e2 & u2]) > h2 && 0 != --i2);
    return a2 <= t2.lookahead ? a2 : t2.lookahead;
  }
  function ue(t2) {
    var e2, n2, r2, i2, o2, a2 = t2.w_size;
    do {
      if (i2 = t2.window_size - t2.lookahead - t2.strstart, t2.strstart >= a2 + (a2 - 262)) {
        vt.arraySet(t2.window, t2.window, a2, a2, 0), t2.match_start -= a2, t2.strstart -= a2, t2.block_start -= a2, e2 = n2 = t2.hash_size;
        do {
          r2 = t2.head[--e2], t2.head[e2] = r2 >= a2 ? r2 - a2 : 0;
        } while (--n2);
        e2 = n2 = a2;
        do {
          r2 = t2.prev[--e2], t2.prev[e2] = r2 >= a2 ? r2 - a2 : 0;
        } while (--n2);
        i2 += a2;
      }
      if (0 === t2.strm.avail_in) break;
      if (n2 = he(t2.strm, t2.window, t2.strstart + t2.lookahead, i2), t2.lookahead += n2, t2.lookahead + t2.insert >= 3) for (o2 = t2.strstart - t2.insert, t2.ins_h = t2.window[o2], t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[o2 + 1]) & t2.hash_mask; t2.insert && (t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[o2 + 3 - 1]) & t2.hash_mask, t2.prev[o2 & t2.w_mask] = t2.head[t2.ins_h], t2.head[t2.ins_h] = o2, o2++, t2.insert--, !(t2.lookahead + t2.insert < 3)); ) ;
    } while (t2.lookahead < 262 && 0 !== t2.strm.avail_in);
  }
  function ce(t2, e2) {
    for (var n2, r2; ; ) {
      if (t2.lookahead < 262) {
        if (ue(t2), t2.lookahead < 262 && 0 === e2) return 1;
        if (0 === t2.lookahead) break;
      }
      if (n2 = 0, t2.lookahead >= 3 && (t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[t2.strstart + 3 - 1]) & t2.hash_mask, n2 = t2.prev[t2.strstart & t2.w_mask] = t2.head[t2.ins_h], t2.head[t2.ins_h] = t2.strstart), 0 !== n2 && t2.strstart - n2 <= t2.w_size - 262 && (t2.match_length = le(t2, n2)), t2.match_length >= 3) if (r2 = Zt._tr_tally(t2, t2.strstart - t2.match_start, t2.match_length - 3), t2.lookahead -= t2.match_length, t2.match_length <= t2.max_lazy_match && t2.lookahead >= 3) {
        t2.match_length--;
        do {
          t2.strstart++, t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[t2.strstart + 3 - 1]) & t2.hash_mask, n2 = t2.prev[t2.strstart & t2.w_mask] = t2.head[t2.ins_h], t2.head[t2.ins_h] = t2.strstart;
        } while (0 != --t2.match_length);
        t2.strstart++;
      } else t2.strstart += t2.match_length, t2.match_length = 0, t2.ins_h = t2.window[t2.strstart], t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[t2.strstart + 1]) & t2.hash_mask;
      else r2 = Zt._tr_tally(t2, 0, t2.window[t2.strstart]), t2.lookahead--, t2.strstart++;
      if (r2 && (oe(t2, false), 0 === t2.strm.avail_out)) return 1;
    }
    return t2.insert = t2.strstart < 2 ? t2.strstart : 2, 4 === e2 ? (oe(t2, true), 0 === t2.strm.avail_out ? 3 : 4) : t2.last_lit && (oe(t2, false), 0 === t2.strm.avail_out) ? 1 : 2;
  }
  function de(t2, e2) {
    for (var n2, r2, i2; ; ) {
      if (t2.lookahead < 262) {
        if (ue(t2), t2.lookahead < 262 && 0 === e2) return 1;
        if (0 === t2.lookahead) break;
      }
      if (n2 = 0, t2.lookahead >= 3 && (t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[t2.strstart + 3 - 1]) & t2.hash_mask, n2 = t2.prev[t2.strstart & t2.w_mask] = t2.head[t2.ins_h], t2.head[t2.ins_h] = t2.strstart), t2.prev_length = t2.match_length, t2.prev_match = t2.match_start, t2.match_length = 2, 0 !== n2 && t2.prev_length < t2.max_lazy_match && t2.strstart - n2 <= t2.w_size - 262 && (t2.match_length = le(t2, n2), t2.match_length <= 5 && (1 === t2.strategy || 3 === t2.match_length && t2.strstart - t2.match_start > 4096) && (t2.match_length = 2)), t2.prev_length >= 3 && t2.match_length <= t2.prev_length) {
        i2 = t2.strstart + t2.lookahead - 3, r2 = Zt._tr_tally(t2, t2.strstart - 1 - t2.prev_match, t2.prev_length - 3), t2.lookahead -= t2.prev_length - 1, t2.prev_length -= 2;
        do {
          ++t2.strstart <= i2 && (t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[t2.strstart + 3 - 1]) & t2.hash_mask, n2 = t2.prev[t2.strstart & t2.w_mask] = t2.head[t2.ins_h], t2.head[t2.ins_h] = t2.strstart);
        } while (0 != --t2.prev_length);
        if (t2.match_available = 0, t2.match_length = 2, t2.strstart++, r2 && (oe(t2, false), 0 === t2.strm.avail_out)) return 1;
      } else if (t2.match_available) {
        if ((r2 = Zt._tr_tally(t2, 0, t2.window[t2.strstart - 1])) && oe(t2, false), t2.strstart++, t2.lookahead--, 0 === t2.strm.avail_out) return 1;
      } else t2.match_available = 1, t2.strstart++, t2.lookahead--;
    }
    return t2.match_available && (r2 = Zt._tr_tally(t2, 0, t2.window[t2.strstart - 1]), t2.match_available = 0), t2.insert = t2.strstart < 2 ? t2.strstart : 2, 4 === e2 ? (oe(t2, true), 0 === t2.strm.avail_out ? 3 : 4) : t2.last_lit && (oe(t2, false), 0 === t2.strm.avail_out) ? 1 : 2;
  }
  function fe(t2, e2, n2, r2, i2) {
    this.good_length = t2, this.max_lazy = e2, this.nice_length = n2, this.max_chain = r2, this.func = i2;
  }
  function pe() {
    this.strm = null, this.status = 0, this.pending_buf = null, this.pending_buf_size = 0, this.pending_out = 0, this.pending = 0, this.wrap = 0, this.gzhead = null, this.gzindex = 0, this.method = 8, this.last_flush = -1, this.w_size = 0, this.w_bits = 0, this.w_mask = 0, this.window = null, this.window_size = 0, this.prev = null, this.head = null, this.ins_h = 0, this.hash_size = 0, this.hash_bits = 0, this.hash_mask = 0, this.hash_shift = 0, this.block_start = 0, this.match_length = 0, this.prev_match = 0, this.match_available = 0, this.strstart = 0, this.match_start = 0, this.lookahead = 0, this.prev_length = 0, this.max_chain_length = 0, this.max_lazy_match = 0, this.level = 0, this.strategy = 0, this.good_match = 0, this.nice_match = 0, this.dyn_ltree = new vt.Buf16(1146), this.dyn_dtree = new vt.Buf16(122), this.bl_tree = new vt.Buf16(78), re(this.dyn_ltree), re(this.dyn_dtree), re(this.bl_tree), this.l_desc = null, this.d_desc = null, this.bl_desc = null, this.bl_count = new vt.Buf16(16), this.heap = new vt.Buf16(573), re(this.heap), this.heap_len = 0, this.heap_max = 0, this.depth = new vt.Buf16(573), re(this.depth), this.l_buf = 0, this.lit_bufsize = 0, this.last_lit = 0, this.d_buf = 0, this.opt_len = 0, this.static_len = 0, this.matches = 0, this.insert = 0, this.bi_buf = 0, this.bi_valid = 0;
  }
  function ge(t2) {
    var e2;
    return t2 && t2.state ? (t2.total_in = t2.total_out = 0, t2.data_type = 2, (e2 = t2.state).pending = 0, e2.pending_out = 0, e2.wrap < 0 && (e2.wrap = -e2.wrap), e2.status = e2.wrap ? 42 : 113, t2.adler = 2 === e2.wrap ? 0 : 1, e2.last_flush = 0, Zt._tr_init(e2), 0) : ee(t2, -2);
  }
  function ve(t2) {
    var e2, n2 = ge(t2);
    return 0 === n2 && ((e2 = t2.state).window_size = 2 * e2.w_size, re(e2.head), e2.max_lazy_match = Qt[e2.level].max_lazy, e2.good_match = Qt[e2.level].good_length, e2.nice_match = Qt[e2.level].nice_length, e2.max_chain_length = Qt[e2.level].max_chain, e2.strstart = 0, e2.block_start = 0, e2.lookahead = 0, e2.insert = 0, e2.match_length = e2.prev_length = 2, e2.match_available = 0, e2.ins_h = 0), n2;
  }
  function ye(t2, e2, n2, r2, i2, o2) {
    if (!t2) return -2;
    var a2 = 1;
    if (-1 === e2 && (e2 = 6), r2 < 0 ? (a2 = 0, r2 = -r2) : r2 > 15 && (a2 = 2, r2 -= 16), i2 < 1 || i2 > 9 || 8 !== n2 || r2 < 8 || r2 > 15 || e2 < 0 || e2 > 9 || o2 < 0 || o2 > 4) return ee(t2, -2);
    8 === r2 && (r2 = 9);
    var s2 = new pe();
    return t2.state = s2, s2.strm = t2, s2.wrap = a2, s2.gzhead = null, s2.w_bits = r2, s2.w_size = 1 << s2.w_bits, s2.w_mask = s2.w_size - 1, s2.hash_bits = i2 + 7, s2.hash_size = 1 << s2.hash_bits, s2.hash_mask = s2.hash_size - 1, s2.hash_shift = ~~((s2.hash_bits + 3 - 1) / 3), s2.window = new vt.Buf8(2 * s2.w_size), s2.head = new vt.Buf16(s2.hash_size), s2.prev = new vt.Buf16(s2.w_size), s2.lit_bufsize = 1 << i2 + 6, s2.pending_buf_size = 4 * s2.lit_bufsize, s2.pending_buf = new vt.Buf8(s2.pending_buf_size), s2.d_buf = 1 * s2.lit_bufsize, s2.l_buf = 3 * s2.lit_bufsize, s2.level = e2, s2.strategy = o2, s2.method = n2, ve(t2);
  }
  Qt = [new fe(0, 0, 0, 0, (function(t2, e2) {
    var n2 = 65535;
    for (n2 > t2.pending_buf_size - 5 && (n2 = t2.pending_buf_size - 5); ; ) {
      if (t2.lookahead <= 1) {
        if (ue(t2), 0 === t2.lookahead && 0 === e2) return 1;
        if (0 === t2.lookahead) break;
      }
      t2.strstart += t2.lookahead, t2.lookahead = 0;
      var r2 = t2.block_start + n2;
      if ((0 === t2.strstart || t2.strstart >= r2) && (t2.lookahead = t2.strstart - r2, t2.strstart = r2, oe(t2, false), 0 === t2.strm.avail_out)) return 1;
      if (t2.strstart - t2.block_start >= t2.w_size - 262 && (oe(t2, false), 0 === t2.strm.avail_out)) return 1;
    }
    return t2.insert = 0, 4 === e2 ? (oe(t2, true), 0 === t2.strm.avail_out ? 3 : 4) : (t2.strstart > t2.block_start && (oe(t2, false), t2.strm.avail_out), 1);
  })), new fe(4, 4, 8, 4, ce), new fe(4, 5, 16, 8, ce), new fe(4, 6, 32, 32, ce), new fe(4, 4, 16, 16, de), new fe(8, 16, 32, 32, de), new fe(8, 16, 128, 128, de), new fe(8, 32, 128, 256, de), new fe(32, 128, 258, 1024, de), new fe(32, 258, 258, 4096, de)];
  var me = { deflateInit: function(t2, e2) {
    return ye(t2, e2, 8, 15, 8, 0);
  }, deflateInit2: ye, deflateReset: ve, deflateResetKeep: ge, deflateSetHeader: function(t2, e2) {
    return t2 && t2.state ? 2 !== t2.state.wrap ? -2 : (t2.state.gzhead = e2, 0) : -2;
  }, deflate: function(t2, e2) {
    var n2, r2, i2, o2;
    if (!t2 || !t2.state || e2 > 5 || e2 < 0) return t2 ? ee(t2, -2) : -2;
    if (r2 = t2.state, !t2.output || !t2.input && 0 !== t2.avail_in || 666 === r2.status && 4 !== e2) return ee(t2, 0 === t2.avail_out ? -5 : -2);
    if (r2.strm = t2, n2 = r2.last_flush, r2.last_flush = e2, 42 === r2.status) if (2 === r2.wrap) t2.adler = 0, ae(r2, 31), ae(r2, 139), ae(r2, 8), r2.gzhead ? (ae(r2, (r2.gzhead.text ? 1 : 0) + (r2.gzhead.hcrc ? 2 : 0) + (r2.gzhead.extra ? 4 : 0) + (r2.gzhead.name ? 8 : 0) + (r2.gzhead.comment ? 16 : 0)), ae(r2, 255 & r2.gzhead.time), ae(r2, r2.gzhead.time >> 8 & 255), ae(r2, r2.gzhead.time >> 16 & 255), ae(r2, r2.gzhead.time >> 24 & 255), ae(r2, 9 === r2.level ? 2 : r2.strategy >= 2 || r2.level < 2 ? 4 : 0), ae(r2, 255 & r2.gzhead.os), r2.gzhead.extra && r2.gzhead.extra.length && (ae(r2, 255 & r2.gzhead.extra.length), ae(r2, r2.gzhead.extra.length >> 8 & 255)), r2.gzhead.hcrc && (t2.adler = $t(t2.adler, r2.pending_buf, r2.pending, 0)), r2.gzindex = 0, r2.status = 69) : (ae(r2, 0), ae(r2, 0), ae(r2, 0), ae(r2, 0), ae(r2, 0), ae(r2, 9 === r2.level ? 2 : r2.strategy >= 2 || r2.level < 2 ? 4 : 0), ae(r2, 3), r2.status = 113);
    else {
      var a2 = 8 + (r2.w_bits - 8 << 4) << 8;
      a2 |= (r2.strategy >= 2 || r2.level < 2 ? 0 : r2.level < 6 ? 1 : 6 === r2.level ? 2 : 3) << 6, 0 !== r2.strstart && (a2 |= 32), a2 += 31 - a2 % 31, r2.status = 113, se(r2, a2), 0 !== r2.strstart && (se(r2, t2.adler >>> 16), se(r2, 65535 & t2.adler)), t2.adler = 1;
    }
    if (69 === r2.status) if (r2.gzhead.extra) {
      for (i2 = r2.pending; r2.gzindex < (65535 & r2.gzhead.extra.length) && (r2.pending !== r2.pending_buf_size || (r2.gzhead.hcrc && r2.pending > i2 && (t2.adler = $t(t2.adler, r2.pending_buf, r2.pending - i2, i2)), ie(t2), i2 = r2.pending, r2.pending !== r2.pending_buf_size)); ) ae(r2, 255 & r2.gzhead.extra[r2.gzindex]), r2.gzindex++;
      r2.gzhead.hcrc && r2.pending > i2 && (t2.adler = $t(t2.adler, r2.pending_buf, r2.pending - i2, i2)), r2.gzindex === r2.gzhead.extra.length && (r2.gzindex = 0, r2.status = 73);
    } else r2.status = 73;
    if (73 === r2.status) if (r2.gzhead.name) {
      i2 = r2.pending;
      do {
        if (r2.pending === r2.pending_buf_size && (r2.gzhead.hcrc && r2.pending > i2 && (t2.adler = $t(t2.adler, r2.pending_buf, r2.pending - i2, i2)), ie(t2), i2 = r2.pending, r2.pending === r2.pending_buf_size)) {
          o2 = 1;
          break;
        }
        o2 = r2.gzindex < r2.gzhead.name.length ? 255 & r2.gzhead.name.charCodeAt(r2.gzindex++) : 0, ae(r2, o2);
      } while (0 !== o2);
      r2.gzhead.hcrc && r2.pending > i2 && (t2.adler = $t(t2.adler, r2.pending_buf, r2.pending - i2, i2)), 0 === o2 && (r2.gzindex = 0, r2.status = 91);
    } else r2.status = 91;
    if (91 === r2.status) if (r2.gzhead.comment) {
      i2 = r2.pending;
      do {
        if (r2.pending === r2.pending_buf_size && (r2.gzhead.hcrc && r2.pending > i2 && (t2.adler = $t(t2.adler, r2.pending_buf, r2.pending - i2, i2)), ie(t2), i2 = r2.pending, r2.pending === r2.pending_buf_size)) {
          o2 = 1;
          break;
        }
        o2 = r2.gzindex < r2.gzhead.comment.length ? 255 & r2.gzhead.comment.charCodeAt(r2.gzindex++) : 0, ae(r2, o2);
      } while (0 !== o2);
      r2.gzhead.hcrc && r2.pending > i2 && (t2.adler = $t(t2.adler, r2.pending_buf, r2.pending - i2, i2)), 0 === o2 && (r2.status = 103);
    } else r2.status = 103;
    if (103 === r2.status && (r2.gzhead.hcrc ? (r2.pending + 2 > r2.pending_buf_size && ie(t2), r2.pending + 2 <= r2.pending_buf_size && (ae(r2, 255 & t2.adler), ae(r2, t2.adler >> 8 & 255), t2.adler = 0, r2.status = 113)) : r2.status = 113), 0 !== r2.pending) {
      if (ie(t2), 0 === t2.avail_out) return r2.last_flush = -1, 0;
    } else if (0 === t2.avail_in && ne(e2) <= ne(n2) && 4 !== e2) return ee(t2, -5);
    if (666 === r2.status && 0 !== t2.avail_in) return ee(t2, -5);
    if (0 !== t2.avail_in || 0 !== r2.lookahead || 0 !== e2 && 666 !== r2.status) {
      var s2 = 2 === r2.strategy ? (function(t3, e3) {
        for (var n3; ; ) {
          if (0 === t3.lookahead && (ue(t3), 0 === t3.lookahead)) {
            if (0 === e3) return 1;
            break;
          }
          if (t3.match_length = 0, n3 = Zt._tr_tally(t3, 0, t3.window[t3.strstart]), t3.lookahead--, t3.strstart++, n3 && (oe(t3, false), 0 === t3.strm.avail_out)) return 1;
        }
        return t3.insert = 0, 4 === e3 ? (oe(t3, true), 0 === t3.strm.avail_out ? 3 : 4) : t3.last_lit && (oe(t3, false), 0 === t3.strm.avail_out) ? 1 : 2;
      })(r2, e2) : 3 === r2.strategy ? (function(t3, e3) {
        for (var n3, r3, i3, o3, a3 = t3.window; ; ) {
          if (t3.lookahead <= 258) {
            if (ue(t3), t3.lookahead <= 258 && 0 === e3) return 1;
            if (0 === t3.lookahead) break;
          }
          if (t3.match_length = 0, t3.lookahead >= 3 && t3.strstart > 0 && (r3 = a3[i3 = t3.strstart - 1]) === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3]) {
            o3 = t3.strstart + 258;
            do {
            } while (r3 === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3] && i3 < o3);
            t3.match_length = 258 - (o3 - i3), t3.match_length > t3.lookahead && (t3.match_length = t3.lookahead);
          }
          if (t3.match_length >= 3 ? (n3 = Zt._tr_tally(t3, 1, t3.match_length - 3), t3.lookahead -= t3.match_length, t3.strstart += t3.match_length, t3.match_length = 0) : (n3 = Zt._tr_tally(t3, 0, t3.window[t3.strstart]), t3.lookahead--, t3.strstart++), n3 && (oe(t3, false), 0 === t3.strm.avail_out)) return 1;
        }
        return t3.insert = 0, 4 === e3 ? (oe(t3, true), 0 === t3.strm.avail_out ? 3 : 4) : t3.last_lit && (oe(t3, false), 0 === t3.strm.avail_out) ? 1 : 2;
      })(r2, e2) : Qt[r2.level].func(r2, e2);
      if (3 !== s2 && 4 !== s2 || (r2.status = 666), 1 === s2 || 3 === s2) return 0 === t2.avail_out && (r2.last_flush = -1), 0;
      if (2 === s2 && (1 === e2 ? Zt._tr_align(r2) : 5 !== e2 && (Zt._tr_stored_block(r2, 0, 0, false), 3 === e2 && (re(r2.head), 0 === r2.lookahead && (r2.strstart = 0, r2.block_start = 0, r2.insert = 0))), ie(t2), 0 === t2.avail_out)) return r2.last_flush = -1, 0;
    }
    return 4 !== e2 ? 0 : r2.wrap <= 0 ? 1 : (2 === r2.wrap ? (ae(r2, 255 & t2.adler), ae(r2, t2.adler >> 8 & 255), ae(r2, t2.adler >> 16 & 255), ae(r2, t2.adler >> 24 & 255), ae(r2, 255 & t2.total_in), ae(r2, t2.total_in >> 8 & 255), ae(r2, t2.total_in >> 16 & 255), ae(r2, t2.total_in >> 24 & 255)) : (se(r2, t2.adler >>> 16), se(r2, 65535 & t2.adler)), ie(t2), r2.wrap > 0 && (r2.wrap = -r2.wrap), 0 !== r2.pending ? 0 : 1);
  }, deflateEnd: function(t2) {
    var e2;
    return t2 && t2.state ? 42 !== (e2 = t2.state.status) && 69 !== e2 && 73 !== e2 && 91 !== e2 && 103 !== e2 && 113 !== e2 && 666 !== e2 ? ee(t2, -2) : (t2.state = null, 113 === e2 ? ee(t2, -3) : 0) : -2;
  }, deflateSetDictionary: function(t2, e2) {
    var n2, r2, i2, o2, a2, s2, h2, l2, u2 = e2.length;
    if (!t2 || !t2.state) return -2;
    if (2 === (o2 = (n2 = t2.state).wrap) || 1 === o2 && 42 !== n2.status || n2.lookahead) return -2;
    for (1 === o2 && (t2.adler = Yt(t2.adler, e2, u2, 0)), n2.wrap = 0, u2 >= n2.w_size && (0 === o2 && (re(n2.head), n2.strstart = 0, n2.block_start = 0, n2.insert = 0), l2 = new vt.Buf8(n2.w_size), vt.arraySet(l2, e2, u2 - n2.w_size, n2.w_size, 0), e2 = l2, u2 = n2.w_size), a2 = t2.avail_in, s2 = t2.next_in, h2 = t2.input, t2.avail_in = u2, t2.next_in = 0, t2.input = e2, ue(n2); n2.lookahead >= 3; ) {
      r2 = n2.strstart, i2 = n2.lookahead - 2;
      do {
        n2.ins_h = (n2.ins_h << n2.hash_shift ^ n2.window[r2 + 3 - 1]) & n2.hash_mask, n2.prev[r2 & n2.w_mask] = n2.head[n2.ins_h], n2.head[n2.ins_h] = r2, r2++;
      } while (--i2);
      n2.strstart = r2, n2.lookahead = 2, ue(n2);
    }
    return n2.strstart += n2.lookahead, n2.block_start = n2.strstart, n2.insert = n2.lookahead, n2.lookahead = 0, n2.match_length = n2.prev_length = 2, n2.match_available = 0, t2.next_in = s2, t2.input = h2, t2.avail_in = a2, n2.wrap = o2, 0;
  }, deflateInfo: "pako deflate (from Nodeca project)" };
  var be = true;
  var we = true;
  try {
    String.fromCharCode.apply(null, [0]);
  } catch (t2) {
    be = false;
  }
  try {
    String.fromCharCode.apply(null, new Uint8Array(1));
  } catch (t2) {
    we = false;
  }
  for (xe = new vt.Buf8(256), ke = 0; ke < 256; ke++) xe[ke] = ke >= 252 ? 6 : ke >= 248 ? 5 : ke >= 240 ? 4 : ke >= 224 ? 3 : ke >= 192 ? 2 : 1;
  var xe;
  var ke;
  xe[254] = xe[254] = 1;
  function Se(t2, e2) {
    if (e2 < 65534 && (t2.subarray && we || !t2.subarray && be)) return String.fromCharCode.apply(null, vt.shrinkBuf(t2, e2));
    for (var n2 = "", r2 = 0; r2 < e2; r2++) n2 += String.fromCharCode(t2[r2]);
    return n2;
  }
  var Fe = function(t2) {
    var e2, n2, r2, i2, o2, a2 = t2.length, s2 = 0;
    for (i2 = 0; i2 < a2; i2++) 55296 == (64512 & (n2 = t2.charCodeAt(i2))) && i2 + 1 < a2 && 56320 == (64512 & (r2 = t2.charCodeAt(i2 + 1))) && (n2 = 65536 + (n2 - 55296 << 10) + (r2 - 56320), i2++), s2 += n2 < 128 ? 1 : n2 < 2048 ? 2 : n2 < 65536 ? 3 : 4;
    for (e2 = new vt.Buf8(s2), o2 = 0, i2 = 0; o2 < s2; i2++) 55296 == (64512 & (n2 = t2.charCodeAt(i2))) && i2 + 1 < a2 && 56320 == (64512 & (r2 = t2.charCodeAt(i2 + 1))) && (n2 = 65536 + (n2 - 55296 << 10) + (r2 - 56320), i2++), n2 < 128 ? e2[o2++] = n2 : n2 < 2048 ? (e2[o2++] = 192 | n2 >>> 6, e2[o2++] = 128 | 63 & n2) : n2 < 65536 ? (e2[o2++] = 224 | n2 >>> 12, e2[o2++] = 128 | n2 >>> 6 & 63, e2[o2++] = 128 | 63 & n2) : (e2[o2++] = 240 | n2 >>> 18, e2[o2++] = 128 | n2 >>> 12 & 63, e2[o2++] = 128 | n2 >>> 6 & 63, e2[o2++] = 128 | 63 & n2);
    return e2;
  };
  var Ce = function(t2) {
    return Se(t2, t2.length);
  };
  var Ae = function(t2) {
    for (var e2 = new vt.Buf8(t2.length), n2 = 0, r2 = e2.length; n2 < r2; n2++) e2[n2] = t2.charCodeAt(n2);
    return e2;
  };
  var ze = function(t2, e2) {
    var n2, r2, i2, o2, a2 = e2 || t2.length, s2 = new Array(2 * a2);
    for (r2 = 0, n2 = 0; n2 < a2; ) if ((i2 = t2[n2++]) < 128) s2[r2++] = i2;
    else if ((o2 = xe[i2]) > 4) s2[r2++] = 65533, n2 += o2 - 1;
    else {
      for (i2 &= 2 === o2 ? 31 : 3 === o2 ? 15 : 7; o2 > 1 && n2 < a2; ) i2 = i2 << 6 | 63 & t2[n2++], o2--;
      o2 > 1 ? s2[r2++] = 65533 : i2 < 65536 ? s2[r2++] = i2 : (i2 -= 65536, s2[r2++] = 55296 | i2 >> 10 & 1023, s2[r2++] = 56320 | 1023 & i2);
    }
    return Se(s2, r2);
  };
  var Te = function(t2, e2) {
    var n2;
    for ((e2 = e2 || t2.length) > t2.length && (e2 = t2.length), n2 = e2 - 1; n2 >= 0 && 128 == (192 & t2[n2]); ) n2--;
    return n2 < 0 || 0 === n2 ? e2 : n2 + xe[t2[n2]] > e2 ? n2 : e2;
  };
  var Oe = function() {
    this.input = null, this.next_in = 0, this.avail_in = 0, this.total_in = 0, this.output = null, this.next_out = 0, this.avail_out = 0, this.total_out = 0, this.msg = "", this.state = null, this.data_type = 2, this.adler = 0;
  };
  var Re = Object.prototype.toString;
  function Be(t2) {
    if (!(this instanceof Be)) return new Be(t2);
    this.options = vt.assign({ level: -1, method: 8, chunkSize: 16384, windowBits: 15, memLevel: 8, strategy: 0, to: "" }, t2 || {});
    var e2 = this.options;
    e2.raw && e2.windowBits > 0 ? e2.windowBits = -e2.windowBits : e2.gzip && e2.windowBits > 0 && e2.windowBits < 16 && (e2.windowBits += 16), this.err = 0, this.msg = "", this.ended = false, this.chunks = [], this.strm = new Oe(), this.strm.avail_out = 0;
    var n2 = me.deflateInit2(this.strm, e2.level, e2.method, e2.windowBits, e2.memLevel, e2.strategy);
    if (0 !== n2) throw new Error(te[n2]);
    if (e2.header && me.deflateSetHeader(this.strm, e2.header), e2.dictionary) {
      var r2;
      if (r2 = "string" == typeof e2.dictionary ? Fe(e2.dictionary) : "[object ArrayBuffer]" === Re.call(e2.dictionary) ? new Uint8Array(e2.dictionary) : e2.dictionary, 0 !== (n2 = me.deflateSetDictionary(this.strm, r2))) throw new Error(te[n2]);
      this._dict_set = true;
    }
  }
  function Ne(t2, e2) {
    var n2 = new Be(e2);
    if (n2.push(t2, true), n2.err) throw n2.msg || te[n2.err];
    return n2.result;
  }
  Be.prototype.push = function(t2, e2) {
    var n2, r2, i2 = this.strm, o2 = this.options.chunkSize;
    if (this.ended) return false;
    r2 = e2 === ~~e2 ? e2 : true === e2 ? 4 : 0, "string" == typeof t2 ? i2.input = Fe(t2) : "[object ArrayBuffer]" === Re.call(t2) ? i2.input = new Uint8Array(t2) : i2.input = t2, i2.next_in = 0, i2.avail_in = i2.input.length;
    do {
      if (0 === i2.avail_out && (i2.output = new vt.Buf8(o2), i2.next_out = 0, i2.avail_out = o2), 1 !== (n2 = me.deflate(i2, r2)) && 0 !== n2) return this.onEnd(n2), this.ended = true, false;
      0 !== i2.avail_out && (0 !== i2.avail_in || 4 !== r2 && 2 !== r2) || ("string" === this.options.to ? this.onData(Ce(vt.shrinkBuf(i2.output, i2.next_out))) : this.onData(vt.shrinkBuf(i2.output, i2.next_out)));
    } while ((i2.avail_in > 0 || 0 === i2.avail_out) && 1 !== n2);
    return 4 === r2 ? (n2 = me.deflateEnd(this.strm), this.onEnd(n2), this.ended = true, 0 === n2) : 2 !== r2 || (this.onEnd(0), i2.avail_out = 0, true);
  }, Be.prototype.onData = function(t2) {
    this.chunks.push(t2);
  }, Be.prototype.onEnd = function(t2) {
    0 === t2 && ("string" === this.options.to ? this.result = this.chunks.join("") : this.result = vt.flattenChunks(this.chunks)), this.chunks = [], this.err = t2, this.msg = this.strm.msg;
  };
  var Pe = { Deflate: Be, deflate: Ne, deflateRaw: function(t2, e2) {
    return (e2 = e2 || {}).raw = true, Ne(t2, e2);
  }, gzip: function(t2, e2) {
    return (e2 = e2 || {}).gzip = true, Ne(t2, e2);
  } };
  var De = function(t2, e2) {
    var n2, r2, i2, o2, a2, s2, h2, l2, u2, c2, d2, f2, p2, g2, v2, y2, m2, b2, w2, x2, k, S2, F2, C2, A;
    n2 = t2.state, r2 = t2.next_in, C2 = t2.input, i2 = r2 + (t2.avail_in - 5), o2 = t2.next_out, A = t2.output, a2 = o2 - (e2 - t2.avail_out), s2 = o2 + (t2.avail_out - 257), h2 = n2.dmax, l2 = n2.wsize, u2 = n2.whave, c2 = n2.wnext, d2 = n2.window, f2 = n2.hold, p2 = n2.bits, g2 = n2.lencode, v2 = n2.distcode, y2 = (1 << n2.lenbits) - 1, m2 = (1 << n2.distbits) - 1;
    t: do {
      p2 < 15 && (f2 += C2[r2++] << p2, p2 += 8, f2 += C2[r2++] << p2, p2 += 8), b2 = g2[f2 & y2];
      e: for (; ; ) {
        if (f2 >>>= w2 = b2 >>> 24, p2 -= w2, 0 === (w2 = b2 >>> 16 & 255)) A[o2++] = 65535 & b2;
        else {
          if (!(16 & w2)) {
            if (0 == (64 & w2)) {
              b2 = g2[(65535 & b2) + (f2 & (1 << w2) - 1)];
              continue e;
            }
            if (32 & w2) {
              n2.mode = 12;
              break t;
            }
            t2.msg = "invalid literal/length code", n2.mode = 30;
            break t;
          }
          x2 = 65535 & b2, (w2 &= 15) && (p2 < w2 && (f2 += C2[r2++] << p2, p2 += 8), x2 += f2 & (1 << w2) - 1, f2 >>>= w2, p2 -= w2), p2 < 15 && (f2 += C2[r2++] << p2, p2 += 8, f2 += C2[r2++] << p2, p2 += 8), b2 = v2[f2 & m2];
          n: for (; ; ) {
            if (f2 >>>= w2 = b2 >>> 24, p2 -= w2, !(16 & (w2 = b2 >>> 16 & 255))) {
              if (0 == (64 & w2)) {
                b2 = v2[(65535 & b2) + (f2 & (1 << w2) - 1)];
                continue n;
              }
              t2.msg = "invalid distance code", n2.mode = 30;
              break t;
            }
            if (k = 65535 & b2, p2 < (w2 &= 15) && (f2 += C2[r2++] << p2, (p2 += 8) < w2 && (f2 += C2[r2++] << p2, p2 += 8)), (k += f2 & (1 << w2) - 1) > h2) {
              t2.msg = "invalid distance too far back", n2.mode = 30;
              break t;
            }
            if (f2 >>>= w2, p2 -= w2, k > (w2 = o2 - a2)) {
              if ((w2 = k - w2) > u2 && n2.sane) {
                t2.msg = "invalid distance too far back", n2.mode = 30;
                break t;
              }
              if (S2 = 0, F2 = d2, 0 === c2) {
                if (S2 += l2 - w2, w2 < x2) {
                  x2 -= w2;
                  do {
                    A[o2++] = d2[S2++];
                  } while (--w2);
                  S2 = o2 - k, F2 = A;
                }
              } else if (c2 < w2) {
                if (S2 += l2 + c2 - w2, (w2 -= c2) < x2) {
                  x2 -= w2;
                  do {
                    A[o2++] = d2[S2++];
                  } while (--w2);
                  if (S2 = 0, c2 < x2) {
                    x2 -= w2 = c2;
                    do {
                      A[o2++] = d2[S2++];
                    } while (--w2);
                    S2 = o2 - k, F2 = A;
                  }
                }
              } else if (S2 += c2 - w2, w2 < x2) {
                x2 -= w2;
                do {
                  A[o2++] = d2[S2++];
                } while (--w2);
                S2 = o2 - k, F2 = A;
              }
              for (; x2 > 2; ) A[o2++] = F2[S2++], A[o2++] = F2[S2++], A[o2++] = F2[S2++], x2 -= 3;
              x2 && (A[o2++] = F2[S2++], x2 > 1 && (A[o2++] = F2[S2++]));
            } else {
              S2 = o2 - k;
              do {
                A[o2++] = A[S2++], A[o2++] = A[S2++], A[o2++] = A[S2++], x2 -= 3;
              } while (x2 > 2);
              x2 && (A[o2++] = A[S2++], x2 > 1 && (A[o2++] = A[S2++]));
            }
            break;
          }
        }
        break;
      }
    } while (r2 < i2 && o2 < s2);
    r2 -= x2 = p2 >> 3, f2 &= (1 << (p2 -= x2 << 3)) - 1, t2.next_in = r2, t2.next_out = o2, t2.avail_in = r2 < i2 ? i2 - r2 + 5 : 5 - (r2 - i2), t2.avail_out = o2 < s2 ? s2 - o2 + 257 : 257 - (o2 - s2), n2.hold = f2, n2.bits = p2;
  };
  var je = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258, 0, 0];
  var Ee = [16, 16, 16, 16, 16, 16, 16, 16, 17, 17, 17, 17, 18, 18, 18, 18, 19, 19, 19, 19, 20, 20, 20, 20, 21, 21, 21, 21, 16, 72, 78];
  var Ie = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577, 0, 0];
  var Me = [16, 16, 16, 16, 17, 17, 18, 18, 19, 19, 20, 20, 21, 21, 22, 22, 23, 23, 24, 24, 25, 25, 26, 26, 27, 27, 28, 28, 29, 29, 64, 64];
  var Ue = function(t2, e2, n2, r2, i2, o2, a2, s2) {
    var h2, l2, u2, c2, d2, f2, p2, g2, v2, y2 = s2.bits, m2 = 0, b2 = 0, w2 = 0, x2 = 0, k = 0, S2 = 0, F2 = 0, C2 = 0, A = 0, z2 = 0, T2 = null, O2 = 0, R2 = new vt.Buf16(16), B2 = new vt.Buf16(16), N2 = null, P2 = 0;
    for (m2 = 0; m2 <= 15; m2++) R2[m2] = 0;
    for (b2 = 0; b2 < r2; b2++) R2[e2[n2 + b2]]++;
    for (k = y2, x2 = 15; x2 >= 1 && 0 === R2[x2]; x2--) ;
    if (k > x2 && (k = x2), 0 === x2) return i2[o2++] = 20971520, i2[o2++] = 20971520, s2.bits = 1, 0;
    for (w2 = 1; w2 < x2 && 0 === R2[w2]; w2++) ;
    for (k < w2 && (k = w2), C2 = 1, m2 = 1; m2 <= 15; m2++) if (C2 <<= 1, (C2 -= R2[m2]) < 0) return -1;
    if (C2 > 0 && (0 === t2 || 1 !== x2)) return -1;
    for (B2[1] = 0, m2 = 1; m2 < 15; m2++) B2[m2 + 1] = B2[m2] + R2[m2];
    for (b2 = 0; b2 < r2; b2++) 0 !== e2[n2 + b2] && (a2[B2[e2[n2 + b2]]++] = b2);
    if (0 === t2 ? (T2 = N2 = a2, f2 = 19) : 1 === t2 ? (T2 = je, O2 -= 257, N2 = Ee, P2 -= 257, f2 = 256) : (T2 = Ie, N2 = Me, f2 = -1), z2 = 0, b2 = 0, m2 = w2, d2 = o2, S2 = k, F2 = 0, u2 = -1, c2 = (A = 1 << k) - 1, 1 === t2 && A > 852 || 2 === t2 && A > 592) return 1;
    for (; ; ) {
      p2 = m2 - F2, a2[b2] < f2 ? (g2 = 0, v2 = a2[b2]) : a2[b2] > f2 ? (g2 = N2[P2 + a2[b2]], v2 = T2[O2 + a2[b2]]) : (g2 = 96, v2 = 0), h2 = 1 << m2 - F2, w2 = l2 = 1 << S2;
      do {
        i2[d2 + (z2 >> F2) + (l2 -= h2)] = p2 << 24 | g2 << 16 | v2 | 0;
      } while (0 !== l2);
      for (h2 = 1 << m2 - 1; z2 & h2; ) h2 >>= 1;
      if (0 !== h2 ? (z2 &= h2 - 1, z2 += h2) : z2 = 0, b2++, 0 == --R2[m2]) {
        if (m2 === x2) break;
        m2 = e2[n2 + a2[b2]];
      }
      if (m2 > k && (z2 & c2) !== u2) {
        for (0 === F2 && (F2 = k), d2 += w2, C2 = 1 << (S2 = m2 - F2); S2 + F2 < x2 && !((C2 -= R2[S2 + F2]) <= 0); ) S2++, C2 <<= 1;
        if (A += 1 << S2, 1 === t2 && A > 852 || 2 === t2 && A > 592) return 1;
        i2[u2 = z2 & c2] = k << 24 | S2 << 16 | d2 - o2 | 0;
      }
    }
    return 0 !== z2 && (i2[d2 + z2] = m2 - F2 << 24 | 64 << 16 | 0), s2.bits = k, 0;
  };
  function Ve(t2) {
    return (t2 >>> 24 & 255) + (t2 >>> 8 & 65280) + ((65280 & t2) << 8) + ((255 & t2) << 24);
  }
  function We() {
    this.mode = 0, this.last = false, this.wrap = 0, this.havedict = false, this.flags = 0, this.dmax = 0, this.check = 0, this.total = 0, this.head = null, this.wbits = 0, this.wsize = 0, this.whave = 0, this.wnext = 0, this.window = null, this.hold = 0, this.bits = 0, this.length = 0, this.offset = 0, this.extra = 0, this.lencode = null, this.distcode = null, this.lenbits = 0, this.distbits = 0, this.ncode = 0, this.nlen = 0, this.ndist = 0, this.have = 0, this.next = null, this.lens = new vt.Buf16(320), this.work = new vt.Buf16(288), this.lendyn = null, this.distdyn = null, this.sane = 0, this.back = 0, this.was = 0;
  }
  function qe(t2) {
    var e2;
    return t2 && t2.state ? (e2 = t2.state, t2.total_in = t2.total_out = e2.total = 0, t2.msg = "", e2.wrap && (t2.adler = 1 & e2.wrap), e2.mode = 1, e2.last = 0, e2.havedict = 0, e2.dmax = 32768, e2.head = null, e2.hold = 0, e2.bits = 0, e2.lencode = e2.lendyn = new vt.Buf32(852), e2.distcode = e2.distdyn = new vt.Buf32(592), e2.sane = 1, e2.back = -1, 0) : -2;
  }
  function Ke(t2) {
    var e2;
    return t2 && t2.state ? ((e2 = t2.state).wsize = 0, e2.whave = 0, e2.wnext = 0, qe(t2)) : -2;
  }
  function Le(t2, e2) {
    var n2, r2;
    return t2 && t2.state ? (r2 = t2.state, e2 < 0 ? (n2 = 0, e2 = -e2) : (n2 = 1 + (e2 >> 4), e2 < 48 && (e2 &= 15)), e2 && (e2 < 8 || e2 > 15) ? -2 : (null !== r2.window && r2.wbits !== e2 && (r2.window = null), r2.wrap = n2, r2.wbits = e2, Ke(t2))) : -2;
  }
  function Ge(t2, e2) {
    var n2, r2;
    return t2 ? (r2 = new We(), t2.state = r2, r2.window = null, 0 !== (n2 = Le(t2, e2)) && (t2.state = null), n2) : -2;
  }
  var He;
  var _e;
  var Xe = true;
  function Ze(t2) {
    if (Xe) {
      var e2;
      for (He = new vt.Buf32(512), _e = new vt.Buf32(32), e2 = 0; e2 < 144; ) t2.lens[e2++] = 8;
      for (; e2 < 256; ) t2.lens[e2++] = 9;
      for (; e2 < 280; ) t2.lens[e2++] = 7;
      for (; e2 < 288; ) t2.lens[e2++] = 8;
      for (Ue(1, t2.lens, 0, 288, He, 0, t2.work, { bits: 9 }), e2 = 0; e2 < 32; ) t2.lens[e2++] = 5;
      Ue(2, t2.lens, 0, 32, _e, 0, t2.work, { bits: 5 }), Xe = false;
    }
    t2.lencode = He, t2.lenbits = 9, t2.distcode = _e, t2.distbits = 5;
  }
  function Ye(t2, e2, n2, r2) {
    var i2, o2 = t2.state;
    return null === o2.window && (o2.wsize = 1 << o2.wbits, o2.wnext = 0, o2.whave = 0, o2.window = new vt.Buf8(o2.wsize)), r2 >= o2.wsize ? (vt.arraySet(o2.window, e2, n2 - o2.wsize, o2.wsize, 0), o2.wnext = 0, o2.whave = o2.wsize) : ((i2 = o2.wsize - o2.wnext) > r2 && (i2 = r2), vt.arraySet(o2.window, e2, n2 - r2, i2, o2.wnext), (r2 -= i2) ? (vt.arraySet(o2.window, e2, n2 - r2, r2, 0), o2.wnext = r2, o2.whave = o2.wsize) : (o2.wnext += i2, o2.wnext === o2.wsize && (o2.wnext = 0), o2.whave < o2.wsize && (o2.whave += i2))), 0;
  }
  var Je = { inflateReset: Ke, inflateReset2: Le, inflateResetKeep: qe, inflateInit: function(t2) {
    return Ge(t2, 15);
  }, inflateInit2: Ge, inflate: function(t2, e2) {
    var n2, r2, i2, o2, a2, s2, h2, l2, u2, c2, d2, f2, p2, g2, v2, y2, m2, b2, w2, x2, k, S2, F2, C2, A = 0, z2 = new vt.Buf8(4), T2 = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
    if (!t2 || !t2.state || !t2.output || !t2.input && 0 !== t2.avail_in) return -2;
    12 === (n2 = t2.state).mode && (n2.mode = 13), a2 = t2.next_out, i2 = t2.output, h2 = t2.avail_out, o2 = t2.next_in, r2 = t2.input, s2 = t2.avail_in, l2 = n2.hold, u2 = n2.bits, c2 = s2, d2 = h2, S2 = 0;
    t: for (; ; ) switch (n2.mode) {
      case 1:
        if (0 === n2.wrap) {
          n2.mode = 13;
          break;
        }
        for (; u2 < 16; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        if (2 & n2.wrap && 35615 === l2) {
          n2.check = 0, z2[0] = 255 & l2, z2[1] = l2 >>> 8 & 255, n2.check = $t(n2.check, z2, 2, 0), l2 = 0, u2 = 0, n2.mode = 2;
          break;
        }
        if (n2.flags = 0, n2.head && (n2.head.done = false), !(1 & n2.wrap) || (((255 & l2) << 8) + (l2 >> 8)) % 31) {
          t2.msg = "incorrect header check", n2.mode = 30;
          break;
        }
        if (8 != (15 & l2)) {
          t2.msg = "unknown compression method", n2.mode = 30;
          break;
        }
        if (u2 -= 4, k = 8 + (15 & (l2 >>>= 4)), 0 === n2.wbits) n2.wbits = k;
        else if (k > n2.wbits) {
          t2.msg = "invalid window size", n2.mode = 30;
          break;
        }
        n2.dmax = 1 << k, t2.adler = n2.check = 1, n2.mode = 512 & l2 ? 10 : 12, l2 = 0, u2 = 0;
        break;
      case 2:
        for (; u2 < 16; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        if (n2.flags = l2, 8 != (255 & n2.flags)) {
          t2.msg = "unknown compression method", n2.mode = 30;
          break;
        }
        if (57344 & n2.flags) {
          t2.msg = "unknown header flags set", n2.mode = 30;
          break;
        }
        n2.head && (n2.head.text = l2 >> 8 & 1), 512 & n2.flags && (z2[0] = 255 & l2, z2[1] = l2 >>> 8 & 255, n2.check = $t(n2.check, z2, 2, 0)), l2 = 0, u2 = 0, n2.mode = 3;
      case 3:
        for (; u2 < 32; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        n2.head && (n2.head.time = l2), 512 & n2.flags && (z2[0] = 255 & l2, z2[1] = l2 >>> 8 & 255, z2[2] = l2 >>> 16 & 255, z2[3] = l2 >>> 24 & 255, n2.check = $t(n2.check, z2, 4, 0)), l2 = 0, u2 = 0, n2.mode = 4;
      case 4:
        for (; u2 < 16; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        n2.head && (n2.head.xflags = 255 & l2, n2.head.os = l2 >> 8), 512 & n2.flags && (z2[0] = 255 & l2, z2[1] = l2 >>> 8 & 255, n2.check = $t(n2.check, z2, 2, 0)), l2 = 0, u2 = 0, n2.mode = 5;
      case 5:
        if (1024 & n2.flags) {
          for (; u2 < 16; ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          n2.length = l2, n2.head && (n2.head.extra_len = l2), 512 & n2.flags && (z2[0] = 255 & l2, z2[1] = l2 >>> 8 & 255, n2.check = $t(n2.check, z2, 2, 0)), l2 = 0, u2 = 0;
        } else n2.head && (n2.head.extra = null);
        n2.mode = 6;
      case 6:
        if (1024 & n2.flags && ((f2 = n2.length) > s2 && (f2 = s2), f2 && (n2.head && (k = n2.head.extra_len - n2.length, n2.head.extra || (n2.head.extra = new Array(n2.head.extra_len)), vt.arraySet(n2.head.extra, r2, o2, f2, k)), 512 & n2.flags && (n2.check = $t(n2.check, r2, f2, o2)), s2 -= f2, o2 += f2, n2.length -= f2), n2.length)) break t;
        n2.length = 0, n2.mode = 7;
      case 7:
        if (2048 & n2.flags) {
          if (0 === s2) break t;
          f2 = 0;
          do {
            k = r2[o2 + f2++], n2.head && k && n2.length < 65536 && (n2.head.name += String.fromCharCode(k));
          } while (k && f2 < s2);
          if (512 & n2.flags && (n2.check = $t(n2.check, r2, f2, o2)), s2 -= f2, o2 += f2, k) break t;
        } else n2.head && (n2.head.name = null);
        n2.length = 0, n2.mode = 8;
      case 8:
        if (4096 & n2.flags) {
          if (0 === s2) break t;
          f2 = 0;
          do {
            k = r2[o2 + f2++], n2.head && k && n2.length < 65536 && (n2.head.comment += String.fromCharCode(k));
          } while (k && f2 < s2);
          if (512 & n2.flags && (n2.check = $t(n2.check, r2, f2, o2)), s2 -= f2, o2 += f2, k) break t;
        } else n2.head && (n2.head.comment = null);
        n2.mode = 9;
      case 9:
        if (512 & n2.flags) {
          for (; u2 < 16; ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          if (l2 !== (65535 & n2.check)) {
            t2.msg = "header crc mismatch", n2.mode = 30;
            break;
          }
          l2 = 0, u2 = 0;
        }
        n2.head && (n2.head.hcrc = n2.flags >> 9 & 1, n2.head.done = true), t2.adler = n2.check = 0, n2.mode = 12;
        break;
      case 10:
        for (; u2 < 32; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        t2.adler = n2.check = Ve(l2), l2 = 0, u2 = 0, n2.mode = 11;
      case 11:
        if (0 === n2.havedict) return t2.next_out = a2, t2.avail_out = h2, t2.next_in = o2, t2.avail_in = s2, n2.hold = l2, n2.bits = u2, 2;
        t2.adler = n2.check = 1, n2.mode = 12;
      case 12:
        if (5 === e2 || 6 === e2) break t;
      case 13:
        if (n2.last) {
          l2 >>>= 7 & u2, u2 -= 7 & u2, n2.mode = 27;
          break;
        }
        for (; u2 < 3; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        switch (n2.last = 1 & l2, u2 -= 1, 3 & (l2 >>>= 1)) {
          case 0:
            n2.mode = 14;
            break;
          case 1:
            if (Ze(n2), n2.mode = 20, 6 === e2) {
              l2 >>>= 2, u2 -= 2;
              break t;
            }
            break;
          case 2:
            n2.mode = 17;
            break;
          case 3:
            t2.msg = "invalid block type", n2.mode = 30;
        }
        l2 >>>= 2, u2 -= 2;
        break;
      case 14:
        for (l2 >>>= 7 & u2, u2 -= 7 & u2; u2 < 32; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        if ((65535 & l2) != (l2 >>> 16 ^ 65535)) {
          t2.msg = "invalid stored block lengths", n2.mode = 30;
          break;
        }
        if (n2.length = 65535 & l2, l2 = 0, u2 = 0, n2.mode = 15, 6 === e2) break t;
      case 15:
        n2.mode = 16;
      case 16:
        if (f2 = n2.length) {
          if (f2 > s2 && (f2 = s2), f2 > h2 && (f2 = h2), 0 === f2) break t;
          vt.arraySet(i2, r2, o2, f2, a2), s2 -= f2, o2 += f2, h2 -= f2, a2 += f2, n2.length -= f2;
          break;
        }
        n2.mode = 12;
        break;
      case 17:
        for (; u2 < 14; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        if (n2.nlen = 257 + (31 & l2), l2 >>>= 5, u2 -= 5, n2.ndist = 1 + (31 & l2), l2 >>>= 5, u2 -= 5, n2.ncode = 4 + (15 & l2), l2 >>>= 4, u2 -= 4, n2.nlen > 286 || n2.ndist > 30) {
          t2.msg = "too many length or distance symbols", n2.mode = 30;
          break;
        }
        n2.have = 0, n2.mode = 18;
      case 18:
        for (; n2.have < n2.ncode; ) {
          for (; u2 < 3; ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          n2.lens[T2[n2.have++]] = 7 & l2, l2 >>>= 3, u2 -= 3;
        }
        for (; n2.have < 19; ) n2.lens[T2[n2.have++]] = 0;
        if (n2.lencode = n2.lendyn, n2.lenbits = 7, F2 = { bits: n2.lenbits }, S2 = Ue(0, n2.lens, 0, 19, n2.lencode, 0, n2.work, F2), n2.lenbits = F2.bits, S2) {
          t2.msg = "invalid code lengths set", n2.mode = 30;
          break;
        }
        n2.have = 0, n2.mode = 19;
      case 19:
        for (; n2.have < n2.nlen + n2.ndist; ) {
          for (; y2 = (A = n2.lencode[l2 & (1 << n2.lenbits) - 1]) >>> 16 & 255, m2 = 65535 & A, !((v2 = A >>> 24) <= u2); ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          if (m2 < 16) l2 >>>= v2, u2 -= v2, n2.lens[n2.have++] = m2;
          else {
            if (16 === m2) {
              for (C2 = v2 + 2; u2 < C2; ) {
                if (0 === s2) break t;
                s2--, l2 += r2[o2++] << u2, u2 += 8;
              }
              if (l2 >>>= v2, u2 -= v2, 0 === n2.have) {
                t2.msg = "invalid bit length repeat", n2.mode = 30;
                break;
              }
              k = n2.lens[n2.have - 1], f2 = 3 + (3 & l2), l2 >>>= 2, u2 -= 2;
            } else if (17 === m2) {
              for (C2 = v2 + 3; u2 < C2; ) {
                if (0 === s2) break t;
                s2--, l2 += r2[o2++] << u2, u2 += 8;
              }
              u2 -= v2, k = 0, f2 = 3 + (7 & (l2 >>>= v2)), l2 >>>= 3, u2 -= 3;
            } else {
              for (C2 = v2 + 7; u2 < C2; ) {
                if (0 === s2) break t;
                s2--, l2 += r2[o2++] << u2, u2 += 8;
              }
              u2 -= v2, k = 0, f2 = 11 + (127 & (l2 >>>= v2)), l2 >>>= 7, u2 -= 7;
            }
            if (n2.have + f2 > n2.nlen + n2.ndist) {
              t2.msg = "invalid bit length repeat", n2.mode = 30;
              break;
            }
            for (; f2--; ) n2.lens[n2.have++] = k;
          }
        }
        if (30 === n2.mode) break;
        if (0 === n2.lens[256]) {
          t2.msg = "invalid code -- missing end-of-block", n2.mode = 30;
          break;
        }
        if (n2.lenbits = 9, F2 = { bits: n2.lenbits }, S2 = Ue(1, n2.lens, 0, n2.nlen, n2.lencode, 0, n2.work, F2), n2.lenbits = F2.bits, S2) {
          t2.msg = "invalid literal/lengths set", n2.mode = 30;
          break;
        }
        if (n2.distbits = 6, n2.distcode = n2.distdyn, F2 = { bits: n2.distbits }, S2 = Ue(2, n2.lens, n2.nlen, n2.ndist, n2.distcode, 0, n2.work, F2), n2.distbits = F2.bits, S2) {
          t2.msg = "invalid distances set", n2.mode = 30;
          break;
        }
        if (n2.mode = 20, 6 === e2) break t;
      case 20:
        n2.mode = 21;
      case 21:
        if (s2 >= 6 && h2 >= 258) {
          t2.next_out = a2, t2.avail_out = h2, t2.next_in = o2, t2.avail_in = s2, n2.hold = l2, n2.bits = u2, De(t2, d2), a2 = t2.next_out, i2 = t2.output, h2 = t2.avail_out, o2 = t2.next_in, r2 = t2.input, s2 = t2.avail_in, l2 = n2.hold, u2 = n2.bits, 12 === n2.mode && (n2.back = -1);
          break;
        }
        for (n2.back = 0; y2 = (A = n2.lencode[l2 & (1 << n2.lenbits) - 1]) >>> 16 & 255, m2 = 65535 & A, !((v2 = A >>> 24) <= u2); ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        if (y2 && 0 == (240 & y2)) {
          for (b2 = v2, w2 = y2, x2 = m2; y2 = (A = n2.lencode[x2 + ((l2 & (1 << b2 + w2) - 1) >> b2)]) >>> 16 & 255, m2 = 65535 & A, !(b2 + (v2 = A >>> 24) <= u2); ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          l2 >>>= b2, u2 -= b2, n2.back += b2;
        }
        if (l2 >>>= v2, u2 -= v2, n2.back += v2, n2.length = m2, 0 === y2) {
          n2.mode = 26;
          break;
        }
        if (32 & y2) {
          n2.back = -1, n2.mode = 12;
          break;
        }
        if (64 & y2) {
          t2.msg = "invalid literal/length code", n2.mode = 30;
          break;
        }
        n2.extra = 15 & y2, n2.mode = 22;
      case 22:
        if (n2.extra) {
          for (C2 = n2.extra; u2 < C2; ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          n2.length += l2 & (1 << n2.extra) - 1, l2 >>>= n2.extra, u2 -= n2.extra, n2.back += n2.extra;
        }
        n2.was = n2.length, n2.mode = 23;
      case 23:
        for (; y2 = (A = n2.distcode[l2 & (1 << n2.distbits) - 1]) >>> 16 & 255, m2 = 65535 & A, !((v2 = A >>> 24) <= u2); ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        if (0 == (240 & y2)) {
          for (b2 = v2, w2 = y2, x2 = m2; y2 = (A = n2.distcode[x2 + ((l2 & (1 << b2 + w2) - 1) >> b2)]) >>> 16 & 255, m2 = 65535 & A, !(b2 + (v2 = A >>> 24) <= u2); ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          l2 >>>= b2, u2 -= b2, n2.back += b2;
        }
        if (l2 >>>= v2, u2 -= v2, n2.back += v2, 64 & y2) {
          t2.msg = "invalid distance code", n2.mode = 30;
          break;
        }
        n2.offset = m2, n2.extra = 15 & y2, n2.mode = 24;
      case 24:
        if (n2.extra) {
          for (C2 = n2.extra; u2 < C2; ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          n2.offset += l2 & (1 << n2.extra) - 1, l2 >>>= n2.extra, u2 -= n2.extra, n2.back += n2.extra;
        }
        if (n2.offset > n2.dmax) {
          t2.msg = "invalid distance too far back", n2.mode = 30;
          break;
        }
        n2.mode = 25;
      case 25:
        if (0 === h2) break t;
        if (f2 = d2 - h2, n2.offset > f2) {
          if ((f2 = n2.offset - f2) > n2.whave && n2.sane) {
            t2.msg = "invalid distance too far back", n2.mode = 30;
            break;
          }
          f2 > n2.wnext ? (f2 -= n2.wnext, p2 = n2.wsize - f2) : p2 = n2.wnext - f2, f2 > n2.length && (f2 = n2.length), g2 = n2.window;
        } else g2 = i2, p2 = a2 - n2.offset, f2 = n2.length;
        f2 > h2 && (f2 = h2), h2 -= f2, n2.length -= f2;
        do {
          i2[a2++] = g2[p2++];
        } while (--f2);
        0 === n2.length && (n2.mode = 21);
        break;
      case 26:
        if (0 === h2) break t;
        i2[a2++] = n2.length, h2--, n2.mode = 21;
        break;
      case 27:
        if (n2.wrap) {
          for (; u2 < 32; ) {
            if (0 === s2) break t;
            s2--, l2 |= r2[o2++] << u2, u2 += 8;
          }
          if (d2 -= h2, t2.total_out += d2, n2.total += d2, d2 && (t2.adler = n2.check = n2.flags ? $t(n2.check, i2, d2, a2 - d2) : Yt(n2.check, i2, d2, a2 - d2)), d2 = h2, (n2.flags ? l2 : Ve(l2)) !== n2.check) {
            t2.msg = "incorrect data check", n2.mode = 30;
            break;
          }
          l2 = 0, u2 = 0;
        }
        n2.mode = 28;
      case 28:
        if (n2.wrap && n2.flags) {
          for (; u2 < 32; ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          if (l2 !== (4294967295 & n2.total)) {
            t2.msg = "incorrect length check", n2.mode = 30;
            break;
          }
          l2 = 0, u2 = 0;
        }
        n2.mode = 29;
      case 29:
        S2 = 1;
        break t;
      case 30:
        S2 = -3;
        break t;
      case 31:
        return -4;
      case 32:
      default:
        return -2;
    }
    return t2.next_out = a2, t2.avail_out = h2, t2.next_in = o2, t2.avail_in = s2, n2.hold = l2, n2.bits = u2, (n2.wsize || d2 !== t2.avail_out && n2.mode < 30 && (n2.mode < 27 || 4 !== e2)) && Ye(t2, t2.output, t2.next_out, d2 - t2.avail_out), c2 -= t2.avail_in, d2 -= t2.avail_out, t2.total_in += c2, t2.total_out += d2, n2.total += d2, n2.wrap && d2 && (t2.adler = n2.check = n2.flags ? $t(n2.check, i2, d2, t2.next_out - d2) : Yt(n2.check, i2, d2, t2.next_out - d2)), t2.data_type = n2.bits + (n2.last ? 64 : 0) + (12 === n2.mode ? 128 : 0) + (20 === n2.mode || 15 === n2.mode ? 256 : 0), (0 === c2 && 0 === d2 || 4 === e2) && 0 === S2 && (S2 = -5), S2;
  }, inflateEnd: function(t2) {
    if (!t2 || !t2.state) return -2;
    var e2 = t2.state;
    return e2.window && (e2.window = null), t2.state = null, 0;
  }, inflateGetHeader: function(t2, e2) {
    var n2;
    return t2 && t2.state ? 0 == (2 & (n2 = t2.state).wrap) ? -2 : (n2.head = e2, e2.done = false, 0) : -2;
  }, inflateSetDictionary: function(t2, e2) {
    var n2, r2 = e2.length;
    return t2 && t2.state ? 0 !== (n2 = t2.state).wrap && 11 !== n2.mode ? -2 : 11 === n2.mode && Yt(1, e2, r2, 0) !== n2.check ? -3 : Ye(t2, e2, r2, r2) ? (n2.mode = 31, -4) : (n2.havedict = 1, 0) : -2;
  }, inflateInfo: "pako inflate (from Nodeca project)" };
  var Qe = { Z_NO_FLUSH: 0, Z_PARTIAL_FLUSH: 1, Z_SYNC_FLUSH: 2, Z_FULL_FLUSH: 3, Z_FINISH: 4, Z_BLOCK: 5, Z_TREES: 6, Z_OK: 0, Z_STREAM_END: 1, Z_NEED_DICT: 2, Z_ERRNO: -1, Z_STREAM_ERROR: -2, Z_DATA_ERROR: -3, Z_BUF_ERROR: -5, Z_NO_COMPRESSION: 0, Z_BEST_SPEED: 1, Z_BEST_COMPRESSION: 9, Z_DEFAULT_COMPRESSION: -1, Z_FILTERED: 1, Z_HUFFMAN_ONLY: 2, Z_RLE: 3, Z_FIXED: 4, Z_DEFAULT_STRATEGY: 0, Z_BINARY: 0, Z_TEXT: 1, Z_UNKNOWN: 2, Z_DEFLATED: 8 };
  var $e = function() {
    this.text = 0, this.time = 0, this.xflags = 0, this.os = 0, this.extra = null, this.extra_len = 0, this.name = "", this.comment = "", this.hcrc = 0, this.done = false;
  };
  var tn = Object.prototype.toString;
  function en(t2) {
    if (!(this instanceof en)) return new en(t2);
    this.options = vt.assign({ chunkSize: 16384, windowBits: 0, to: "" }, t2 || {});
    var e2 = this.options;
    e2.raw && e2.windowBits >= 0 && e2.windowBits < 16 && (e2.windowBits = -e2.windowBits, 0 === e2.windowBits && (e2.windowBits = -15)), !(e2.windowBits >= 0 && e2.windowBits < 16) || t2 && t2.windowBits || (e2.windowBits += 32), e2.windowBits > 15 && e2.windowBits < 48 && 0 == (15 & e2.windowBits) && (e2.windowBits |= 15), this.err = 0, this.msg = "", this.ended = false, this.chunks = [], this.strm = new Oe(), this.strm.avail_out = 0;
    var n2 = Je.inflateInit2(this.strm, e2.windowBits);
    if (n2 !== Qe.Z_OK) throw new Error(te[n2]);
    if (this.header = new $e(), Je.inflateGetHeader(this.strm, this.header), e2.dictionary && ("string" == typeof e2.dictionary ? e2.dictionary = Fe(e2.dictionary) : "[object ArrayBuffer]" === tn.call(e2.dictionary) && (e2.dictionary = new Uint8Array(e2.dictionary)), e2.raw && (n2 = Je.inflateSetDictionary(this.strm, e2.dictionary)) !== Qe.Z_OK)) throw new Error(te[n2]);
  }
  function nn(t2, e2) {
    var n2 = new en(e2);
    if (n2.push(t2, true), n2.err) throw n2.msg || te[n2.err];
    return n2.result;
  }
  en.prototype.push = function(t2, e2) {
    var n2, r2, i2, o2, a2, s2 = this.strm, h2 = this.options.chunkSize, l2 = this.options.dictionary, u2 = false;
    if (this.ended) return false;
    r2 = e2 === ~~e2 ? e2 : true === e2 ? Qe.Z_FINISH : Qe.Z_NO_FLUSH, "string" == typeof t2 ? s2.input = Ae(t2) : "[object ArrayBuffer]" === tn.call(t2) ? s2.input = new Uint8Array(t2) : s2.input = t2, s2.next_in = 0, s2.avail_in = s2.input.length;
    do {
      if (0 === s2.avail_out && (s2.output = new vt.Buf8(h2), s2.next_out = 0, s2.avail_out = h2), (n2 = Je.inflate(s2, Qe.Z_NO_FLUSH)) === Qe.Z_NEED_DICT && l2 && (n2 = Je.inflateSetDictionary(this.strm, l2)), n2 === Qe.Z_BUF_ERROR && true === u2 && (n2 = Qe.Z_OK, u2 = false), n2 !== Qe.Z_STREAM_END && n2 !== Qe.Z_OK) return this.onEnd(n2), this.ended = true, false;
      s2.next_out && (0 !== s2.avail_out && n2 !== Qe.Z_STREAM_END && (0 !== s2.avail_in || r2 !== Qe.Z_FINISH && r2 !== Qe.Z_SYNC_FLUSH) || ("string" === this.options.to ? (i2 = Te(s2.output, s2.next_out), o2 = s2.next_out - i2, a2 = ze(s2.output, i2), s2.next_out = o2, s2.avail_out = h2 - o2, o2 && vt.arraySet(s2.output, s2.output, i2, o2, 0), this.onData(a2)) : this.onData(vt.shrinkBuf(s2.output, s2.next_out)))), 0 === s2.avail_in && 0 === s2.avail_out && (u2 = true);
    } while ((s2.avail_in > 0 || 0 === s2.avail_out) && n2 !== Qe.Z_STREAM_END);
    return n2 === Qe.Z_STREAM_END && (r2 = Qe.Z_FINISH), r2 === Qe.Z_FINISH ? (n2 = Je.inflateEnd(this.strm), this.onEnd(n2), this.ended = true, n2 === Qe.Z_OK) : r2 !== Qe.Z_SYNC_FLUSH || (this.onEnd(Qe.Z_OK), s2.avail_out = 0, true);
  }, en.prototype.onData = function(t2) {
    this.chunks.push(t2);
  }, en.prototype.onEnd = function(t2) {
    t2 === Qe.Z_OK && ("string" === this.options.to ? this.result = this.chunks.join("") : this.result = vt.flattenChunks(this.chunks)), this.chunks = [], this.err = t2, this.msg = this.strm.msg;
  };
  var rn = { Inflate: en, inflate: nn, inflateRaw: function(t2, e2) {
    return (e2 = e2 || {}).raw = true, nn(t2, e2);
  }, ungzip: nn };
  var on = {};
  (0, vt.assign)(on, Pe, rn, Qe);
  for (an = on, sn = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", hn = new Uint8Array(256), ln = 0; ln < sn.length; ln++) hn[sn.charCodeAt(ln)] = ln;
  var an;
  var sn;
  var hn;
  var ln;
  var un;
  var cn = function(t2) {
    return (function(t3) {
      for (var e2 = "", n2 = 0; n2 < t3.length; n2++) e2 += String.fromCharCode(t3[n2]);
      return e2;
    })(an.inflate((function(t3) {
      var e2, n2, r2, i2, o2, a2 = 0.75 * t3.length, s2 = t3.length, h2 = 0;
      "=" === t3[t3.length - 1] && (a2--, "=" === t3[t3.length - 2] && a2--);
      var l2 = new Uint8Array(a2);
      for (e2 = 0; e2 < s2; e2 += 4) n2 = hn[t3.charCodeAt(e2)], r2 = hn[t3.charCodeAt(e2 + 1)], i2 = hn[t3.charCodeAt(e2 + 2)], o2 = hn[t3.charCodeAt(e2 + 3)], l2[h2++] = n2 << 2 | r2 >> 4, l2[h2++] = (15 & r2) << 4 | i2 >> 2, l2[h2++] = (3 & i2) << 6 | 63 & o2;
      return l2;
    })(t2)));
  };
  var dn = { Courier: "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", "Courier-Bold": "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", "Courier-Oblique": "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", "Courier-BoldOblique": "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", Helvetica: "eJyNnVtzG8mxrf+KAk/nRGh8eBWleZPnItsaj0ZXWNvhB5BsUdgE0TLAFgjt2P/9AI2uzJUrV7X8olB/q4CuyspaVX0p8H8mP7V3d83yfvLj5MPfu/Xspnl0enH05Nmjs6dHz84mjye/tsv732d3za7AX5rF1+Z+fjXb426xUHh2N19shTBt5jef92f5e3M97+525K/3s8X86vnyZrEre7Q7Xv86f2iu/5jfX32e/Hi/6prHk58+z1azq/tm9bbZf/aXh/tmed1cv2nvZsuhbn/+c/sw+fGfPxw/efL4h5OT88fHR0dHj5+dHv/r8eT9rvBqMV82f7Tr+f28XU5+/GEng/Du8/zqdtms15Mfz3f8Q7Na98UmR0cnf9p90e4kv7e7Juyb81P7Zbvat+LR/7n6v4+Onz09f7z/96L/99n+32dH/b8Xj55ft5fNo7fb9X1zt3701+VVu/rSrmb3zfWfHj16vlg8erP/nvWjN826WX3dUQvVo/n60ezR/Wp23dzNVreP2k+Pfpsv2/vtl+aHXaHFo+cvHs2W1/+vXT2a775g3V2u59fz2WrerP+0q+wvu1Ndz5c3b68+N30f9DV5e7/7yGx1XdRdwZ9mX/4ydMnF8dPHk3+Uo/OT08eT5+urfaBXg/hzY8c/nBxdPJ68vb/+y3QnPun/+2H336dPD7319+Z+Nb/ahfOf/zOZ/mPy48nFTvh9V5H1l9kuiv/7mHDzcLWY3Rk/PT8/8H937S5alwtTzs+fHJRld3e576abZdau28VitjL+dNctPf/SrK72SV6EJ08uDsLsbietd9Hxmp2cQA36/vbanZ4O3zdbNctF86km0cdKNWbr/Teub73iT8+GTy26dQ7O1W5szvIpPm+/fG6WufiuKfP2OvP1Yrb+nIP1rVm1mbbLJsP7jSh5/3nViLKf2m4l6PyrKLuePwjYfG1E3zYhpp4O86VIq6t20YoIrZu7eZSsBxZ7E0i0+Xc3W2R8s2p2g1k0899ds+6NpijHR8dDRs9E+j3P6M+GLkom/pTRz/mDvzg6Pj6gX/2DJQIv8nf9Jcfpr96yvV3u0d/yGV/m9v/mY69k69/zGX/P9XqVv/6PXOp1/q43+YNvcyTe5Q++zx/8YOjZ2dDT01zqHxl9zGf8rxzVy91cdtvcB99wcafFgcqfi6Zy9sRM5Wo+v5qvrrq73B/d3rXXu+kHxkgwuFAZ+9gso8ucElfCgMW4zQ36lEvdZPQ5V3me0X/net3mUouclyJawnWE730Rwz6b9CrXSzi8iH2XP/g1Z+8ml3rIaJvRN6jqmedXTISTJ0clK1eV8jEbzRn7bLyfL66bHJLDXH/dbkScw/TsU8F9v0zz5DguI+7Tfl2IRmuf2arJ49OiXc0FXzeVb7nqVrt5/MoDePzsGIbNet6vW1MTy7JFD6ubbr5T7tp7vXTYy/0Xf0em0Jee/TQXTCygdis5uR64nt3cqDntwHEtRiuOfd81qwbG/umFLYZmN6vZFz/b6XnJrN0FRAMZF1ypb+blbD0S4XF1pRcL1gFR7y8ZDrFZLOZf1vO1kHZtvf/cdmGxaG5f5v2Q3N5zq9lXUdnZVXcv8MHLPy2ah6xVRtbd7GrVihNfrhp14uv2fnYVRpxL811PYgDc0HAcemV3l3O7NbdYpHbLm9mqu1vMOnGa9ma3zrwVXzdbhcWT9ctdyFkXnvuyZ3fdOnz56vrTbqEXVoa+QomTrC9AIvczvIIzPDm3M9ztnK5b4CnsamMmprzr/aBfr8UEtogntpRqI7cVSdvksrvxubsi3uW9mGL+mrrUnSBmoE//MW98apKd6l8Xe89XR7kGZbq4nn+dQ0L7R2LNfMEsBodXO37IV3rqQzZFUgxssu4vvmiYQFPzV/r5wlBxXO+IGY0H/0ylhzr6gF8FpJP4NcPOI+Ai5KQ4sWroRXHwq3LTQ5yKXMfXhTEPvJU6Lr+rCvjwqOVoNFVf6cvm2KVU7duisUI4k1VChsxk89fsiTYU5/HsZxdDnRftt2Z5IzL3TTyFX8WNJmc3OkiE6MOrNpGsKm294rb69U+OnJ3m3ed2JVr1is7uYai4wVviZ2USo7DZaOKMtYjpya2/w7Hu+lXOStSXUtCiWONkq8UE77rF/fzLYivqRQ30JA8NPLsolyaz1f18trief/qU+2pbt4bf43k8YceS5ZfRNBuZdbJk6VQZnsuaDdYy5vcYIJ8M6Yvw/ttuxYA34ewSaNXeNku8EDJzXDU383Vc+voQjZ0N03EeF+Yc3W5Uh+sRD3ZlDbmqRKalyPi4rKTUf9EIP3tW1q79ra54I8zi/Mv95wx/SgZoZq586/R4aON9Zd5oqrNjbRZ8Xls+jGRlDLBfL9PQsFsRXClzhVqP1Kae2jS6rg3KPI7t3KPLEp4xy7qgWdyLGz73waTdEzftiCPW43vXiZZQzC1Ucp3pY4FC71eqcYXztNyw6H18l8CrXSKv8/e9Tfn67FnJV72ifTk6//4WO84vJeyxjjLFZAtuGTFMzmvT2W+x2haHXdQ+zxYwNZRBvr80oVvd1hdjLr+MyyZPte90YGUoNLUG3UQzxQYN3ap6VffdW7lAtAyWNT8rPXi9swn10KONXQRWqC2ti+XPzs3Or+dXymh/jl8EC7Ox5e7vsX+8upV+ezOe10p1b60soZ9XTTpeDlgPUJ3NiEcWlL/Upnt2CrtFLBtqC7K4ErBvGx0KlSrcj55p0d7s+3vZinC3dTPtslSG8u6rKiP5ZvyKFmZyj3klfZdyHrebO8u8aHbPr43xX7r948h/PZ68bFbLP2bz1f4h8j8nz/cPqyePfzg9+tfj4ejgHgEd6hnRYOoIX8Sjg6sEhA1D4VU8ylXAqTdw66pAD+M/oOA8QRlCFtjh7lBAh4GD6HU4erc7Oj7xwxK0wEL7QXm/Ozz3oxIAQCEAwCEAQEsAAFEAQLEAABuGdmC9oyD5sDu6sKNp0D7uG3jkh6VJyKDugLsQ1i4nQ1dJhk4mQ5eToasmQyeSobNYABti4eTr7ujMjjbhaBuPSosAQc0HOhTC0WmIQmKcxqlzHqxFeSEQDVvjcuwW9ZVAlVrKoWxi7kKTqB+N6840mXvUBBrjxmmgF/46IxzyxnjcuyAHf5HBAQyRDRhXXmBiNgSTyBWMa2swmf3BBDYJE6JTFAx2UdA0l0LjMMbuYYKwkKJ1ucPYTIyP5aSwFZMqOVkxGJNrOZmsxoToNwWD6RS0yWgrEHmQ8WxEgx+gERmicBonI3LORlSUFwKRERmXRlTUVwJVaimNyMTc6SZRpxvXnW4yd7oJZETGyYgKf50RGpExNiIXpBEVGYzIEBmRcWVEJmYjMomMyLg2IpPZiExgIzIhGlHBYEQFTXMpNCJjbEQmCCMqWpc7jI3I+FhOCiMyqZKTFSMyuZaTyYhMiEZUMBhRQZuMtgKRERnPRoShQTeKnAIbRfIlEtmcgvyixsmmoii9KhR5VeNjDZHWFUvkXIk6JUwUddbEMpw6USVPiyIZWxBfVzhaXBTY50iVZhfKgONFTrYXReV9sUQ2wKiTC0ZRW2Esw34YVTbFqEZnDBrYY+DTSnk0yiiwW0ZVWGYo0FVSgc0zit8dGsJGoz42NCqGGsuMDo1krVGN/ho0MNnANxW+rXHy3Chm43WCtouUOgQlstwgseGC+EJTMluUpNVCgVea1qsuTRb1nEeoUhahpHMIS3AGoUbWihIZK0ivJUVTRcyWGjRpqFAC7BQpmSlKykpRz0aKKtkoStpEsQRbKGpsoKhF+wQFzBPoVJZF40TMtomaME2QO9nNbJgofSfJhVmiWk/yilFiiZEkTyaJWrRIUMAggW4k3WpK1ohSNsah9eiKhijkxskPnbMZFuWFQGSDxqUHFvWVQJVaSuszMaeESZQPxnUymMyZYAJ5nXEyusJfZ4QWZ4z9zQVpbkUGZzNEtmZceZqJ2dBMIjczrq3MZPYxE9jETIgOVjDYV0HTXAqNyxi7lgnCsorW5Q5jszI+lpPCpkyq5GTFoEyu5WSyJhOiLxUMplTQJqOtQORFxrMRlbqiEzmjgLpAXgQCm5FJLxQjO3JB+pHJrxSrVVZakqu5/12jBHBBZ4DrnAKukC+5QMZkwmvB0JocsjeBIs3JdHAnZ2RPLih/cjUblGvkUC5oi3KdPcoVNilXoksZB5syNhXl0KgcslO5IqzKxE50IZuVC6PpKuzKtVq6VgzL9Wq6JstyJXqWcTAtYxvBtoqRb7mQjatUDI3LGQXXBTIuENi4THqhGBmXC9K4TH6lWK2y0rhczZngGmWCCzoTXOdMcIWMywUyLhNeC4bG5ZCNCxRpXKaDcTkj43JBGZer2bhcI+NyQRuX62xcrrBxuRKNyzgYl7GpKIfG5ZCNyxVhXCZ2ogvZuFwYTVdhXK7V0rViXK5X0zUZlyvRuIyDcRnbCLZVjIzLhWxcq+GHPrwKhVBgCybLMsyGNQgvMiGzKlha1SC+ykRXT5pU0XKfF4V6vGDd30Xl3i6crKlgMqYBv04ETakgtiTj0pAGFeyoEDKjgpUVFS0bUVHIhgrWJlRUtqDC2YAKj/YzUDCfgUxTGTSegth2ChemM0hd6h42nIJHEk+YTVF04lWMpqiVxEsmU3i0mIGCwQxkk8g2E7KWgrOxDOmOzmKIQmicvMU5m0tRXghE9mJc+ktRXwlUqaW0GBNzV5tEfW1cd7bJ3NsmkM8YJ6Mp/HVGaDXG2GtckGZTZHAbQ2Q3xpXfmJgNxyRyHOPackxmzzGBTceE6DoFg+0UNM2l0HiMsfOYIKynaF3uMDYf42M5KezHpEpOVgzI5FpOJgsyIXpQwWBCBW0y2gpEPmQ8GdGfh9w89iPvDEMhfsBD9xgtUQNEAQPFYgXMwgRsiJCTw+96Pf7hxMjw010F/QSFTo1YoQGVV+KoZMFcfBj+XLzgVLxYc/qACfSRn3fouXVPfxQ7s0fFxQGFPgKeurynpY8AWU8As54ANvQEkGKpjtwLfh5swLW9Azzzo9I6QFBlpyWA/rUWuQGVToDwGaIYGqdAGlfRNDGH1CSKq3EOrgkcYRNimA1TrAv/kMMwzaUg9IYo/sZzJ3Du0/lSd/T7CGN3FMTdUTh3R+GyO4oouqNI3B2Fp+4oQuqOIlB3FMzdMfAPOQzTXAq7oyDujsJFdwwSd8eAqTt+HXriqR+VUwEq8QcUQg8cKgS0BByQxRqYhRnYEGEgJbiOZrag6I/iCqpHpQWAxHqq52kp1dO4iuoRrZB6RoujnoV1UU9KCxyV3jp25CuM/iguYnoUV/4HlJc0PU+rmQO1bX8Bx/VNj2jt0jNatuxZG49yndtKBVtZwTbXpJWLrF4RdWzjcr9HcaX/K44JiP5qPy7P7cicyVGJPqKw2D8IfxtG2GH18TccYYBKfgIKkQIOkQJaIgXI4gHM+gzYkJ9ASogczeJRbsEst2BWacFMtmCWWzATLZiJFsxSC2a5BXGl9be8xNqjLnyky83sKm3qZJu63Ca+SABFtLYTre1Ca19ODtfh534U7a9Hwut6nryup9HreiQvFnuFXLBnZdQBipb3cvC3Mz+Kc/9L9DdEecZ/Sf6GFPwNcJz+XwZ/A0aT/svB3+Ao17mtVLCVFWxzTdjfQBF1NH8DFNceLyd4Tfxyki6HX6asBp5c+eUkXf++FFkNCrnyy0m+4H054WvdPdmGbNnmrN7m7A0GjOOCBPoyUtVooSLfPTWNIVL1cKJCPLJIpkFGKo23qEJ6kEAZTSoNSFZF6lORPAq4QB6xVIKGDKk8RkjmIR3ltiqMhkWOeSryvYazE5CqTYEKjbedrYJUco2ogoGQQF5CqrIVKpIdhgqQ2ZCqfYcKsQWRzG5EcjSmKG5rI4ztitRkH79NhhvLx35o95SRxdvJrnyIh/vLygs76u+unvmh3csDhjftHMcffc2S8SfGtxas3zAQgFKf/xb2VB8T4zjU9lST/EEwCEvYcXxGjAMkdxyTVgtV0DleuEuXYsGRU7t0B6nca8HwGePwuSDDh7eOmEH48N5RaWm6eZQEEb6i1cIXdA5fEbc5Fhw+4yJ8YXCGIEYlhZJkHdBQ6ENVweAGIYQ4KinQUVbhDiWqQc+lUuiTEcpopm6oGuFQYJimQjcY4w5wQYa+yB8Eg3AXhIE2xiE2QQS3aLWwBp0DWsRtjgUH0XgK327JC3cb+qN4EdujeK3eI3Fd2/N0XdvTeF3bI7p67RldvfYsXL32JF6rvxr6/syP4rLzVe5vFz7YjPpq6GOPyz92R0/s6KP1/yvsZkDQdKflNoKf0m4jDKj4NHSDIeoL49QhxlWvmJi7xiTqH+PcSSZwT5kQu8sw9RnO3xQG7r3K7E0q9CPO3acRQY/idH5BiPpWTeYkUS+nx34DD3snob8jp06PIvV8FFX3xxI5B6JOiRBFzoaockpENeZF1Cg50k5uFT1Ok7F93KoIJEzatnwqOKRO2s58oTglUXUzs9IpnYLGOQWbziCjkFI+oUTZhJLKJdRzJqFKeYQSZxFqnEOoxQxChfKHtqzmOHHu1Des5gKQN7Rj8zRRyBnax3mRKeVLZRdnVilXQOFMKVuCIE0MUY4YpwQxrrLDxJwaJlFeGOekMIEzwoSYDoYpF3BjH4WBs6CyrY9U6H/c8nYaEfQ87oK7IER9rvbAkUS9XTB3dbzNgT3OCnU8y9T/LKs04DI5G7gEJQXLnBusc4qwHjOFVUoYkt9VY8rpk2SVRVQIkokUyClSILVIgQxjhRKN5ZxvVILSjlTOPtvDA3nnjDLOBco1F1SWuZrzyzXKLBc4p1zhbHIl5pFzyqCwY48jwllT26/HMmRK2MJ2SgyyI2xru2BGGSE3tbFGWWCc+79cbkL3G6LeN06db1z1vYm5602injfOHW8C97sJsdsNU6/jbQgKA/d55SYEqdDjeAviNCLob7wrcUGIelvdkyCJ+rpg7urySih0tSHqauPU1cZVV5uYu9ok6mrj3NUmcFebELvaMHU1vthNYeCurrzWTSp0Nb7yfBoRdDW+BX1BiLpavQNNEnV1wdTVfwy9PLyS/gf2MLLSu8jii78g4D0xwPbqLzB/wxegv+ILsLzjC6j0ILBZaJm9oQIovkXYI/HkrufpcV1P4zO6HtEzt57RQ8aehfcEexIfuP0B/Xb81FBjmdQfxYdKPSoJiig/vu55euh0oPDEFXB8ft0jeh7dM3rfbc/aeJTr3FYq2MoKtrkm/DgUFFFHe/AJKD4d/wNHxxD91xN8A74/im/A90i8Ad/z9AZ8T+Mb8D2Sb8D3Cr0B3zN6A75n4Q34N5PDWw8nfhRdu0fCmHuePLmn0Y57JN9h6hXy6J6V+AOKDvxmMN9TP4qvNr7JluvCextEb7CXAIlR/oZ6CWgc5W9EL4FC4/9N6CVgYfy/CXPEmzA9vBmmAdc+xhH0hsx/oOUWJfS+IUoB4yoPTMzJYBJlhHGdFiZzbphACWKcsgRvMp8Sonyp3GQmFTLHEKWPcZVDJuZEMomyybhOKZM5r0zg5DIhZli+j25omgPxMZfirFM3zQepPFmF1DNEqWdcpZ6JOfVMotQzrlPPZE49Eyj1jFPq4QP2U0KUepXH66RC6hmi1DOuUs/EnHomUeoZ16lnMqeeCZx6JsTUwxcIKEOmORAfcylOPfX2QJHS+34nUuA0HHnfTxcRKanf99NqJT0r7/tpmVNVv+8nVUxb/UZDRZUpHMpgIkeB0zmqMqljEZHasQAneFQraR4LpWSPckr5KFPipxc9ZJZOa6H8WPtEGhDVtzwOBd5OeB/k20naB/mWn3US5uK8zYtwKp62OCYhfSQ0iz8WRProLr/xWrY/pGvZntG1bM/UtWwv5GvZHtO1bM/4WraHfC3bw3gt2yO6ln03GNmZH8WR9C5ZFvA0Zt6hOQGSo+NdsCFg8d3Rd2g4jmaxETPRA3YN/sRRrQNmugNmogP8Mhy+V8V/luNvF+L+0at2AT78DpIRPkdVaERr7eI8sEpzG93ccH2OvITBq92IKDQqCp+3Xz43fb2889pYpBXNaWtVb3XVW9FTfOmOkqi+XbtjudxhfvHuxVZ0KBq0Ev1De7hAWTd385wZXSzUidN0tbh1Om6diBu/6IySiFunur3Lyb+Jh1s6FI3BV86G8+EG61Iy7bBOAnux3mOdVBGytMs6Ccmf8z7rpFCw0k5rFsCz09UPc+Xe6uqHJfLx2tUPy+zo6eqHOXl74TPR7OTyJpDVGx/tX2X6ptX6N9m/CdXu5YnAOJmLr3rCwOfFEH+NqmWaIUxgG3JhLFRqwnBNzBom0tRhvBbGPIkUJc0kRWhF4TSnmDDaTjW7mFZLido8Y3qtrWnGMaGSGWnuKcJKsVoI0lTkgpyPiiwmpSJ1oniankwY7QI1UZlW64LalGV6rQvy5GVKZdRuBNsqVmu+mtXCBUeY26KSvjPKaZ6Lso57LKOiH0ukPohynv+ingMedQ57VNOMmG7KnEmBZ8eRmzK6iJgp9U0ZrVZmzcpNGS3zDKpvykh1Vg1ZnlOjzDNrVP+DjJKzbCwxnlF5xo3ydxIqzb5RZael+wLR7eRNA/3F9fbkuTnKyZ1J/n7I5WxNJdScHYvwzB3V8U4Rs3jQ81we5Lb6wTyvR/k/iI6c42OJ8YSszvex1HiE8twf5dG8zOuAIK/qynj48sqAZL0+CIXUKiEU6KofzSuGKP8HnStXD7HEeOdWVxKx1HjnilVF1Ec9aVNVtnVlPHR5zfF+WGic+VGcI9/jggKQmCvf08IBaJwV34cFAjC69/0eFgJA4hT3fsKvH72fpDePypMBbGvaIcWcWq13SLGY2592SDHnSOQdUizEmKQdUsQpOpWdReHxCMZJ7yySIkVsZGeRLJFjp3cWSZGjWNlZJNUYT72zSIkU2bFNNvBoCYOrNtkIiQJb3WQj9BxUtclGSBxQuclGaDGYapNNliiQ9R0o5QEcxjDtQGFO0dM7UFjMcUs7UJhzxPIOFBZirNIOFOIUpcrOjfe8PaGuUMBqOzcqsgrfyM6NSgkKZnXnRkXn0FZ2blRUCvTolgVWOexhy0JiFOq8ZSEJKrxyy0LSKKRiy0JSOIxpy0LiFLrKG/7OOVz2xw6eK0bhcoHC5YIKl6s5XK5RuFzgcLnC4XIlhss5hcsECpdxDtfwA+7PM6FQFUyBKliFqWg5SEWhEBXMASqcw1N4DE6hFJoBU2AGSmH5MITkqR+VcACKvyX6IYUBePot0Q/YfED0W6IfQrOBhd8S/YDNdfQitOdF7LkexSsuF17Fo5gKPRL93fPU1z2N/dwjecuqV6j3exZvTvUodu8e+W/E9kdxu0GPSggAhYYAT5sSeloaAsiqC8x6DNjQY0BKCxyVK9szIOU20HlBsZObnJh2jweRTsxGJma4fwM452sj8rUR+Wp3ZBy18Sg3o63UuZV1bnPl+E4KKKLadssEUB5TcG/EOgTvSXjPdaFnu5yNXSX1Opl6XU49vpkAikjKTiRlF5JyOrjeuR/F17Wm6HqAxC6IKbke0LgLYhpcDxjtx5iC6wGJ2x+mE3x1coreBUi8JDkl7wIaX4ecCu8ChV58nKJ3AYqvOE4nuOdnit4FKNr3NHkX8GTCU/QuQGS10+BdwMIEO0XvclSc6qmRvX7qR6VNgOI7m9NkVMDT7wNN2agAx1/amwajAkY/lzdFo/KGtaFAm5uhfgl6SkYFNFdO/xL0NBgVsPhL0FM0KkdmVN4fXSjQ5YaoXzmckiMBzQ3RP2I4DY4ETMQ//kbhnmzDONnm8bxN4/bjYGTDD2V9RCdDZg80gcW7wCDgrV/Adr8XmD+kBOg3bQGWO7WA7Bmks72lPT23I5sqHcWp0jlOlU5tqnTEU6UrPlU6s6nSkU2Vhvply5k1wh8FAosLso/J1LBs/pWyj2hryGj6+xh8DQuW+AOy+Dsrk/sTIMOyzAvRZxrRXH/4hqzS3ka3Nz5bAy7i0Ig4NCoO/MBsz+ZhOM3juOsRbVb+OHglfEcrgtDWGtzqBreiYekZGUg++ADa4zBgoqN9decMV3eeAF0coZ2wl65mJZ22kk5YSXpeBJJymU65TEcugw8tEuOGpMcWSZDNVA8uksYNzo8ukpLaxw8vEmc/xe2Fg1ml7YXMlb2q7YUskdHWtheyzJabthcyJ/MtHB3KGA9JE8iLjcvxaqoYtKbxyDWBfcmEZE6mkFMbjxfRxmnE8jMr/hpVy+TgJrCNuzAWKmXorglXN7EWx+TvJlTjmJy+CGD3hsjzjbPxF6EV35umABNGg6UmA9Nq8ahNC6bX4pXmBxN4kkhPOVkQ00WRcM4wVvNbPXuYOmKraR4xoTKZmF613TytmEK2S48jFeYWqweSSpMBqTySVDKHRT6UVGJqvHgsqSSeeUCDyQcpzT8oqSkI9TwLoUoTEUp6LsISPB2hRjMSSjQpgYQOjJitAjWanVCSRoIFhJegzHaCGjsGaslkUaT5CiWassLz6mAc4km2+L5K1dP0hRrPYEH7TjjVPBZkMZWhPhLuNKGhNhbuNK2BBjMbUprcUOL5DbRWnyPNcqh9L6BqrkN5JGC1GQ+LpAsiFHniQ43nPvX6hNDEDAgqToKIR2YFPRVigXHnTxMiapU5EYuMTQ55ZkQxTg77ncJfLav2R5tw5D+X3h/F+3M9SvfhimXi9xa0yWibP8inMZ7PNVgwnqugTUbb/EE+l/F8rvDOE5ww8E2Fbyvfw+ePYq4EdCVUAehG0q38Bj45SvnU5SUcOG9Bm4y2+YN8OuP5XPYuBZzM2Eawrfgsn8+FfEJ7GwFOaGwj2FZ8lk/oQj4h/M37k0A2iWzTp/hE4m/eDwr+WeuTiDYZbfMH+VTqz1ofpMsdvdxbix3FFxv2ZGHn7I/ihNej+PwfhPjM6nKS3pC4nOCfGLxEBwcknrRdkl8DjU/aLoU7g0JP2i6DFwMLP5x4GTrncoJPFy4x/oBSXa9wOXZeyG3Qb1Vkr9JdiPOAb3NJ/T1pz+Z5wLe5ZOV70i9blG8y4VaV1t92mPIn6y+zq30Izwfaf3H+OyJHWSYtRypeeBv6aqMijrT90UPQtkGj3uaBNlDdaYa5Pjghn8Zv2OQvfciltrkUV1TN0YOkU8Mw17ZwqC3uRKQvfciltrkU11btTCySeuu5VE2+9axErLxeHkT+UCm/rZRPDaotGwZdXbads8ItorXGafqqjTzBgyy7lWW5HZUVSFH9Mi41A6TUDtCwIYA3+iQPuvRWl06NQS23ht91Hmqb3nUmDi3Iyy9DD7nUNpfiGqsV2SClt16HauW3XlmACoslnLMHUW4rynGl5bJu0NLLp0Pl8sunLECtxTrQ2YMotxXluNZybXjQPk0O96NO/SguwnpU7j4BEu9K9Dwt1Xoa35XoEb0R0TN6I6Jn4Y2InsS3PT5BxJ3sxsOiWa/7mx9PC4wfanJD6Y2cA9INzW/kHGh6I6fHuf38Rk7PRPvbeJTrrF6/6bmsYJtrol+/6RVRR3r9pke5Q+gvcn/KS6AnURjoYdW0v77ot1n6kd0fcWQ38QDFLZQHoVxmrwSirzVO3+1cnUDsD5UCnay2O1Sr4sTxb8yJPy+n/7Lc7TASTvwo+sUtjgRE+XLmlkYCUhgJgONVzm0YCcDoWuZ2GAlwlOvcVirYygq2uSY8EkARdWzjVeItjoQB5V3rWqC2VPasV1TR6PqO9UqB3FeV/epa5ejU9qtLua0Ko2GRvV3fjK4LjDarkg61nehapiSpbEQ/qHeT4QaxH0XP6JH4qfKe411gp/Gnynskf6q8V+inyntGP1Xes/BT5XeDDR1WNXdoQ4Cwdj1dhsYuc2OXlcYuZWOXubHLamOXorFL0dhlamy8T7gMTV/mpvNScaDhkfhRRBSEygNxEnM48uNw4jow4mE4CRyi9Cg8YggWXuJTIDhs6hJ/kMKvIh1FRLGr/CYSiTl2+ReRiOvY5d9DYoFjl34OKWKIXfgxpBgIjp264VCk/FsRR0rgOI79UoQsImJa+Z0IqVbiW/mVCC2nWOsfiVAixj3/RIQKZeqD6g9EDAXKrW3oA0MUfeMq7ibmiJtEsTauo2wyx9cEjqwJMab5ccAS7/1TIDiC6t7/QdqtF+hu/57QDfp2OLF/ZBOO/FqpDavoNq+iW7mKLosTrkq6MUocKoU3Rgk95PNsBaKK1h9etvJW45nQuN7pVuNQ03SrUfGHSgW2NU4N+s4TSljfcZvUrcYsQXvoVmOmD/K0W02pHaMPO1u+OXcWMdcfb84N1cSbc4Qe8nm2AlGF649L29Hd/Kxy3UmGJpCyqSoP1aps6wo1j+XcysrG+zbfgmQB2hRuQTJ7ECfbKkZ1H3myXC42+jt65+cRla9hbhsaicddjSTCqVmy/Y3EfZMjCb7TkYSy3ZGw7XmM/DKjK4EqYSiPCjMvj/2SMiTGs4ivc8nrXcNn95mLajSV6jWV6jVjvdTUeyn+sTDSKj3Y1HqwqfXgp4xEh95UMjDeAmP1c0ZzgSrxnI/FbV6P27wSm3ktNvNabP47I1HqdjQGC4EqDV6Mf5H9ZbXI7zISbVxWzrmsJO1ytC7LyvhuBaqcuB3r3bbeu22ld9OfqSO51vltJaxtpYlfBCrTDNnMv3PRlUCVAK0qPbMa7RkRsXXlBOvKCdZVO12Pnlqh0Q90AlXq2o1lS1fPlq6SLXxdxXItW7qaVXR6ItwvNC7ivL/JyN+XN7TNpWyRwRyaT9K3XKNvlQh/q2TDNzEL6b99apiXXXiReRy/YZMRrLnya2ht5TW0tv4a2heo6Ol5If7wy9A2fIRO8EV/9/AttXeHol4Ty+tIh8dt9FWmnrm6aD7dly89/P+H8wtTywf7Vc5RxrbSyVqopvjKlf6YW5jQLK+UFu0hl1hX8MgJ1yMnRGtT6nerM/TFYZithlX8sR/F20IrXLsDEjeJVrRiBxpvDa3COh0Y3fFZweociL0wb2h4Ke4UwGGwnBvZLdoOg3QFyzUg2B7A3hyAQ2uAlMYAKm1xFA9CRzlfhINUz0XtY4PXOdmtqU7sYBkOhm8FMuQbEjwP8CH4Tr5g3M2SPPCwT8HL7b7zzA/CuZx32JwuhaLTXdapLutSl9HsCULuyy735TBXOviKzduGg6HmQLyKAyx31GAoGqLxaJwGpXE1Mk3Mw9MkGqPGeaCawKPVhDhkDdO49RubmBx8u/M8Yh/GRmJiGBbZYVpKEVNinhimnDBOiQGvGDNR47aIi0x0o+ToNzFaQMHuA4UsM4mOYDjagmPhDSZGg7Db1KmD2SoKz35RFDcHI8o54KEnhaLTUVVGIp54sqJTRftKetzJvJJI0Wbg3j6FZptJdB1xy35Qwt9qIkTWk/5SE3NlPfIPNZFE1pP/TBMLbD3przQRJuuhP9J0yjRYT8FuPUZiPhkW+WRayidTYj4ZpowxThkDuxKYKNMo4iIT3ShpPSZG6ynYraeQZSbRegxH63EsrMfEaD32Mn7qYLYe8beR6BPuLkaU9cA7AxSKTkdVWY94YYAVnSraetLbAswriRStB14VoNBsM4nWI94TKEp4eo0GFAW2oaiyGUVVWlIsIowpFmB7imoyqSgnq4oyGVYU2baCSplKWrSwIIKRRU45GkWVqbFEzteoU9ZGkbMzqpyjQa1yaVmhyKLGx0KhrTAWIUMMIthi4MsaJ4uMIhklicouYxEyzSB+qaRXMtCgChsNOvhl5NJS+VUiGVK21/qLRLrEd1KXDXfsLSJdZjS9kwWrV4ik9rUS4m2NkzXXXh866HlrldhSVd5kGD7C129DobTqJw7foPfWrdPkTRy/obLhci3+lHhS8Hukp5ZP6BEhVfhOHxu0hXM42v/NXCbxbqBjcauviB8Smdr910L2fz7+WSRlpiUMM2RUyo3e4Q7uaRYH5XBf+OswzR/M5ivO7YDKhA4ovoPtHF+8dmpvWzvyt6ed+evizso+Zif26rShkghPrU1Rb3Kb/N16QLpNjWxTfHXecW5qI5raiKa28SjXua1UsJUVbHNN0nvtrog6+hvsjnLs6fd2N2XdeG5H8f2+TVghOorLQufpLcBNWAA68lWfM1/qOSvrOye2qDNUEuqJtckXfRtMKEBxG88mJRTwtL7dcEIBjmvdTUgoYLSq3QwJBUe5zm2lgq2sYJtrkn6GxxVRR//RHUdxQb3BhDoE/2GC2/ceMPiA4va9hxR84Ol52wMHH3DcNPcQgg+Mtu9ti6v6kY1mR+aqjsTOli27qtO4h2UbXdUZbcLZoqs6iRtStji9HhmKBZrcKNqytM226lw2SuxI2gZbdSTayhuOtsVW/SjXWe0n2rKtOs010duFttFWncWNQdtgq4Z8+TJEHx9InBCiNqUHEsxVg9UDCZao6fmBBAvcHfxAgjHFIS1dKRaiKOekcUpM5yOxECnqUs5T0ypxShlrQi1OrUCVBsosNrHeEM5n4zqpTa61hdPbeKVvU6LDK9OQ60gpAihRxqOk4oN6DhGqFCWUOBKocceiFscAKhQq9bsaOVj6AzweUKIhEaTxYImBEdQ8NlCuxzKNENRGYtlqWm+7HC2ojzaQxwxKethgiZE28uBBqZ4UPIS+lfXquR3FNfi3sF4FlNfg33i9ChTXq47j0vxbXK86o6X5t7Je9aNc57ZSwVZWsM01SetVV0Qdfb3qKF4rfMOZiBHVP81EiYvGqZkoSbkf0kzEnFubZyISWoEqDZS9pGYiliqVrXRanolYoO5LM9HAy/0qhaiJxqkPnYumm5ib7lLuQ9MoLMa53SZwHxahFajSQNmHJtYbwn1oXPehybW2cB8apz7EX0GqYWpq0Kg/oyZCEQrkcEQ5923QKWRB47gEkfsZxbaCR4Ig+zwUGG8o933QdP+HImNt5TwIGuTCv/73/wO+9kRf", "Helvetica-Bold": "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", "Helvetica-Oblique": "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", "Helvetica-BoldOblique": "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", "Times-Roman": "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", "Times-Bold": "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", "Times-Italic": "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", "Times-BoldItalic": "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", Symbol: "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", ZapfDingbats: "eJxtmNtu20YQhl+F4FULyMGeD7pz3AY1ChtG7NpFA18w1NomIlECSRcxgrx7SVk7+wOdG8H5OJydf2Z2d5gf9cV+t0v9VK/r+6vXsXlOlbHe28paq229qj/t++m62aXZ4J/m8PRb1z9/baZxefK63Z6eXN5dVMvTCh83u277xr/6kLrnl2XNq7TpXnczuZyabdee98/b2VzM/x4/dd/T5qab2pd6PQ2vaVVfvDRD005puE3Lu7eH1HbN9hTjx4/77/X6y5lcnUmjVzHIVVDicVX/1W/SsO36dLMfu6nb9/X6TAoBD+5euvZbn8axXtuZ36dhPJrVQqgPQoh5hev91LWLkIv94W1Ygq9+aX+tZAx2tfz64284/sblN/rqfLP/mqrbt3FKu7G67Nv9cNgPzZQ2H6rz7bb6vLgZq89pTMO/M/xfEqturJpqSM/d7GJIm2oamk3aNcO3av80O5xh3yyKmm1193ZIT02bqovTKjP+MAf++7zsZvZ3276kYyWWXB0z99S18/PbafPHQ71W4fjn/fxnFO+ZvkrT0LVzTr78qB/+nk38bHM9exgP8zr1z9U7jt6840YW5uSJKcZOCaBBnKgm5mU8MVNYyMwWFvO7Ukagkmgg6sDWQ5yFFqjzUrLEaQ3BEmiwNsMSaZS0vgWfOkPHWQowNeTUc0kumnxZvsgPxlGai6VTGUqAVCTQ6QkWnc77DKEiLktSUBJKqHIQZ86d8gCpHYoiEzMsb1ubYy8vW50DChB5ZhGqrijD0EqUIeiaEHIfCg5Kpuu0ApiToaGPSY0uaQsyr65L2oKi1yFt1PLaQ3lzfXTgXodGoJYzglndSLDMPg1sTPJpQJHJigw0QrGERqD9YhyTOgONQDUyuF1zaxuokc/BW2ztXCMrGZ9WMW1oQZHIXWNBkSCfRZEL5BMUiZw6CzVSFCfUSGZFNjIldoKDkonTKQiJIGzWmFd3BizJJ9SINoLDriOfUCOZS+zg+KGD1qGiLNMLxtJD1/ns00ON6EzyUCM6vbxhoBKaqbG3DFQCNiL1iHccBPV0DHhQH/JW8EW90dkyFKGywCJU0WkVSvSGeiSUODWFFD0HYdPQVoiRgfPMA+/nnRgiAyNYSjpWNQcNSMrtFCUH4ZIRpSCWocFCSuhCEY6hoUClc0WC52BJlCYYLQdhN+hygRRRlo5BKRRLS6oihSqh+ZzzRGG1Mo4Iz1LoP0qsxDGFzk0JE42ji0jCPejomJKCuwil4m5CiRMEUMVSzVLDUstSx1Juc0oVWMpqY295qVltmtWmWW2a1aZZbZrVplltmtWmWW2G1WZYbYbVZlhthtVmWG2G1WZYbYbVZlhtltVmWW2W1WZZbZbVZlltltVmWW2W1QYjQCh7E2aAQHeGhCFgPoNoy8KNb2wxBhmGKBxoUZXlLGsLI6AsftEDHV0wIURVbANLcTKlGGBIKPOAxCmhePCKUwFzAmpDFRQvjA9R06Hq8TONvshgKDCuRAZTXigUxjxNFfKRo3CLhnIJBMFRvMZpqpNBMlQJzGT5WFQMVQI/AikPMIhEU1aDjqJvQwmjSHB05cC9jbYwc5UtAHNLhDw41ha+lEqF4JaH3gmB61SYcqInxTDmQK8v08vjqv4zDf1N0w3Lf4A8/vwPpfK11w==" };
  !(function(t2) {
    t2.Courier = "Courier", t2.CourierBold = "Courier-Bold", t2.CourierOblique = "Courier-Oblique", t2.CourierBoldOblique = "Courier-BoldOblique", t2.Helvetica = "Helvetica", t2.HelveticaBold = "Helvetica-Bold", t2.HelveticaOblique = "Helvetica-Oblique", t2.HelveticaBoldOblique = "Helvetica-BoldOblique", t2.TimesRoman = "Times-Roman", t2.TimesRomanBold = "Times-Bold", t2.TimesRomanItalic = "Times-Italic", t2.TimesRomanBoldItalic = "Times-BoldItalic", t2.Symbol = "Symbol", t2.ZapfDingbats = "ZapfDingbats";
  })(un || (un = {}));
  for (fn = {}, pn = (function() {
    function t2() {
      var t3 = this;
      this.getWidthOfGlyph = function(e2) {
        return t3.CharWidths[e2];
      }, this.getXAxisKerningForPair = function(e2, n2) {
        return (t3.KernPairXAmounts[e2] || {})[n2];
      };
    }
    return t2.load = function(e2) {
      var n2 = fn[e2];
      if (n2) return n2;
      var r2 = cn(dn[e2]), i2 = Object.assign(new t2(), JSON.parse(r2));
      return i2.CharWidths = i2.CharMetrics.reduce((function(t3, e3) {
        return t3[e3.N] = e3.WX, t3;
      }), {}), i2.KernPairXAmounts = i2.KernPairs.reduce((function(t3, e3) {
        var n3 = e3[0], r3 = e3[1], i3 = e3[2];
        return t3[n3] || (t3[n3] = {}), t3[n3][r3] = i3, t3;
      }), {}), fn[e2] = i2, i2;
    }, t2;
  })(), gn = cn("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"), vn = JSON.parse(gn), yn = function(t2, e2) {
    var n2 = this;
    this.canEncodeUnicodeCodePoint = function(t3) {
      return t3 in n2.unicodeMappings;
    }, this.encodeUnicodeCodePoint = function(t3) {
      var e3 = n2.unicodeMappings[t3];
      if (!e3) {
        var r2 = String.fromCharCode(t3), i2 = "0x" + (function(t4, e4, n3) {
          for (var r3 = "", i3 = 0, o3 = e4 - t4.length; i3 < o3; i3++) r3 += n3;
          return r3 + t4;
        })(t3.toString(16), 4, "0"), o2 = n2.name + ' cannot encode "' + r2 + '" (' + i2 + ")";
        throw new Error(o2);
      }
      return { code: e3[0], name: e3[1] };
    }, this.name = t2, this.supportedCodePoints = Object.keys(e2).map(Number).sort((function(t3, e3) {
      return t3 - e3;
    })), this.unicodeMappings = e2;
  }, mn = { Symbol: new yn("Symbol", vn.symbol), ZapfDingbats: new yn("ZapfDingbats", vn.zapfdingbats), WinAnsi: new yn("WinAnsi", vn.win1252) }, bn = function(t2) {
    return Object.keys(t2).map((function(e2) {
      return t2[e2];
    }));
  }, wn = bn(un), xn = function(t2) {
    return wn.includes(t2);
  }, kn = function(t2, e2) {
    return t2.x === e2.x && t2.y === e2.y && t2.width === e2.width && t2.height === e2.height;
  }, Sn = function(t2) {
    return "`" + t2 + "`";
  }, Fn = function(t2) {
    return "'" + t2 + "'";
  }, Cn = function(t2) {
    var e2 = typeof t2;
    return "string" === e2 ? Fn(t2) : "undefined" === e2 ? Sn(t2) : t2;
  }, An = function(t2, e2, n2) {
    for (var r2 = new Array(n2.length), i2 = 0, o2 = n2.length; i2 < o2; i2++) {
      var a2 = n2[i2];
      r2[i2] = Cn(a2);
    }
    var s2 = r2.join(" or ");
    return Sn(e2) + " must be one of " + s2 + ", but was actually " + Cn(t2);
  }, zn = function(t2, e2, n2) {
    Array.isArray(n2) || (n2 = bn(n2));
    for (var r2 = 0, i2 = n2.length; r2 < i2; r2++) if (t2 === n2[r2]) return;
    throw new TypeError(An(t2, e2, n2));
  }, Tn = function(t2, e2, n2) {
    Array.isArray(n2) || (n2 = bn(n2)), zn(t2, e2, n2.concat(void 0));
  }, On = function(t2, e2, n2) {
    Array.isArray(n2) || (n2 = bn(n2));
    for (var r2 = 0, i2 = t2.length; r2 < i2; r2++) zn(t2[r2], e2, n2);
  }, Rn = function(t2) {
    return null === t2 ? "null" : void 0 === t2 ? "undefined" : "string" == typeof t2 ? "string" : isNaN(t2) ? "NaN" : "number" == typeof t2 ? "number" : "boolean" == typeof t2 ? "boolean" : "symbol" == typeof t2 ? "symbol" : "bigint" == typeof t2 ? "bigint" : t2.constructor && t2.constructor.name ? t2.constructor.name : t2.name ? t2.name : t2.constructor ? String(t2.constructor) : String(t2);
  }, Bn = function(t2, e2) {
    return "null" === e2 ? null === t2 : "undefined" === e2 ? void 0 === t2 : "string" === e2 ? "string" == typeof t2 : "number" === e2 ? "number" == typeof t2 && !isNaN(t2) : "boolean" === e2 ? "boolean" == typeof t2 : "symbol" === e2 ? "symbol" == typeof t2 : "bigint" === e2 ? "bigint" == typeof t2 : e2 === Date ? t2 instanceof Date : e2 === Array ? t2 instanceof Array : e2 === Uint8Array ? t2 instanceof Uint8Array : e2 === ArrayBuffer ? t2 instanceof ArrayBuffer : e2 === Function ? t2 instanceof Function : t2 instanceof e2[0];
  }, Nn = function(t2, e2, n2) {
    for (var r2 = new Array(n2.length), i2 = 0, o2 = n2.length; i2 < o2; i2++) {
      var a2 = n2[i2];
      "null" === a2 && (r2[i2] = Sn("null")), "undefined" === a2 && (r2[i2] = Sn("undefined")), "string" === a2 ? r2[i2] = Sn("string") : "number" === a2 ? r2[i2] = Sn("number") : "boolean" === a2 ? r2[i2] = Sn("boolean") : "symbol" === a2 ? r2[i2] = Sn("symbol") : "bigint" === a2 ? r2[i2] = Sn("bigint") : a2 === Array ? r2[i2] = Sn("Array") : a2 === Uint8Array ? r2[i2] = Sn("Uint8Array") : a2 === ArrayBuffer ? r2[i2] = Sn("ArrayBuffer") : r2[i2] = Sn(a2[1]);
    }
    var s2 = r2.join(" or ");
    return Sn(e2) + " must be of type " + s2 + ", but was actually of type " + Sn(Rn(t2));
  }, Pn = function(t2, e2, n2) {
    for (var r2 = 0, i2 = n2.length; r2 < i2; r2++) if (Bn(t2, n2[r2])) return;
    throw new TypeError(Nn(t2, e2, n2));
  }, Dn = function(t2, e2, n2) {
    Pn(t2, e2, n2.concat("undefined"));
  }, jn = function(t2, e2, n2) {
    for (var r2 = 0, i2 = t2.length; r2 < i2; r2++) Pn(t2[r2], e2, n2);
  }, En = function(t2, e2, n2, r2) {
    if (Pn(t2, e2, ["number"]), Pn(n2, "min", ["number"]), Pn(r2, "max", ["number"]), r2 = Math.max(n2, r2), t2 < n2 || t2 > r2) throw new Error(Sn(e2) + " must be at least " + n2 + " and at most " + r2 + ", but was actually " + t2);
  }, In = function(t2, e2, n2, r2) {
    Pn(t2, e2, ["number", "undefined"]), "number" == typeof t2 && En(t2, e2, n2, r2);
  }, Mn = function(t2, e2, n2) {
    if (Pn(t2, e2, ["number"]), t2 % n2 != 0) throw new Error(Sn(e2) + " must be a multiple of " + n2 + ", but was actually " + t2);
  }, Un = function(t2, e2) {
    if (!Number.isInteger(t2)) throw new Error(Sn(e2) + " must be an integer, but was actually " + t2);
  }, Vn = function(t2, e2) {
    if (![1, 0].includes(Math.sign(t2))) throw new Error(Sn(e2) + " must be a positive number or 0, but was actually " + t2);
  }, Wn = new Uint16Array(256), qn = 0; qn < 256; qn++) Wn[qn] = qn;
  var fn;
  var pn;
  var gn;
  var vn;
  var yn;
  var mn;
  var bn;
  var wn;
  var xn;
  var kn;
  var Sn;
  var Fn;
  var Cn;
  var An;
  var zn;
  var Tn;
  var On;
  var Rn;
  var Bn;
  var Nn;
  var Pn;
  var Dn;
  var jn;
  var En;
  var In;
  var Mn;
  var Un;
  var Vn;
  var Wn;
  var qn;
  Wn[22] = p(""), Wn[24] = p("\u02D8"), Wn[25] = p("\u02C7"), Wn[26] = p("\u02C6"), Wn[27] = p("\u02D9"), Wn[28] = p("\u02DD"), Wn[29] = p("\u02DB"), Wn[30] = p("\u02DA"), Wn[31] = p("\u02DC"), Wn[127] = p("\uFFFD"), Wn[128] = p("\u2022"), Wn[129] = p("\u2020"), Wn[130] = p("\u2021"), Wn[131] = p("\u2026"), Wn[132] = p("\u2014"), Wn[133] = p("\u2013"), Wn[134] = p("\u0192"), Wn[135] = p("\u2044"), Wn[136] = p("\u2039"), Wn[137] = p("\u203A"), Wn[138] = p("\u2212"), Wn[139] = p("\u2030"), Wn[140] = p("\u201E"), Wn[141] = p("\u201C"), Wn[142] = p("\u201D"), Wn[143] = p("\u2018"), Wn[144] = p("\u2019"), Wn[145] = p("\u201A"), Wn[146] = p("\u2122"), Wn[147] = p("\uFB01"), Wn[148] = p("\uFB02"), Wn[149] = p("\u0141"), Wn[150] = p("\u0152"), Wn[151] = p("\u0160"), Wn[152] = p("\u0178"), Wn[153] = p("\u017D"), Wn[154] = p("\u0131"), Wn[155] = p("\u0142"), Wn[156] = p("\u0153"), Wn[157] = p("\u0161"), Wn[158] = p("\u017E"), Wn[159] = p("\uFFFD"), Wn[160] = p("\u20AC"), Wn[173] = p("\uFFFD");
  var Kn;
  var Ln = function(t2) {
    for (var e2 = new Array(t2.length), n2 = 0, r2 = t2.length; n2 < r2; n2++) e2[n2] = Wn[t2[n2]];
    return String.fromCodePoint.apply(String, e2);
  };
  var Gn = (function() {
    function t2(t3) {
      this.populate = t3, this.value = void 0;
    }
    return t2.prototype.getValue = function() {
      return this.value;
    }, t2.prototype.access = function() {
      return this.value || (this.value = this.populate()), this.value;
    }, t2.prototype.invalidate = function() {
      this.value = void 0;
    }, t2.populatedBy = function(e2) {
      return new t2(e2);
    }, t2;
  })();
  var Hn = (function(t2) {
    function n2(e2, n3) {
      var r2 = "Method " + e2 + "." + n3 + "() not implemented";
      return t2.call(this, r2) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var _n = (function(t2) {
    function n2(e2) {
      var n3 = "Cannot construct " + e2 + " - it has a private constructor";
      return t2.call(this, n3) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var Xn = (function(t2) {
    function n2(e2, n3) {
      var r2 = function(t3) {
        var e3, n4;
        return null !== (e3 = null == t3 ? void 0 : t3.name) && void 0 !== e3 ? e3 : null === (n4 = null == t3 ? void 0 : t3.constructor) || void 0 === n4 ? void 0 : n4.name;
      }, i2 = "Expected instance of " + (Array.isArray(e2) ? e2.map(r2) : [r2(e2)]).join(" or ") + ", but got instance of " + (n3 ? r2(n3) : n3);
      return t2.call(this, i2) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var Zn = (function(t2) {
    function n2(e2) {
      var n3 = e2 + " stream encoding not supported";
      return t2.call(this, n3) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var Yn = (function(t2) {
    function n2(e2, n3) {
      var r2 = "Cannot call " + e2 + "." + n3 + "() more than once";
      return t2.call(this, r2) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var Jn = (function(t2) {
    function n2(e2) {
      var n3 = "Missing catalog (ref=" + e2 + ")";
      return t2.call(this, n3) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var Qn = (function(t2) {
    function n2() {
      return t2.call(this, "Can't embed page with missing Contents") || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var $n = (function(t2) {
    function n2(e2) {
      var n3, r2, i2, o2 = "Unrecognized stream type: " + (null !== (i2 = null !== (r2 = null === (n3 = null == e2 ? void 0 : e2.contructor) || void 0 === n3 ? void 0 : n3.name) && void 0 !== r2 ? r2 : null == e2 ? void 0 : e2.name) && void 0 !== i2 ? i2 : e2);
      return t2.call(this, o2) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var tr = (function(t2) {
    function n2() {
      return t2.call(this, "Found mismatched contexts while embedding pages. All pages in the array passed to `PDFDocument.embedPages()` must be from the same document.") || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var er = (function(t2) {
    function n2(e2) {
      var n3 = "Attempted to convert PDFArray with " + e2 + " elements to rectangle, but must have exactly 4 elements.";
      return t2.call(this, n3) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var nr = (function(t2) {
    function n2(e2) {
      var n3 = 'Attempted to convert "' + e2 + '" to a date, but it does not match the PDF date string format.';
      return t2.call(this, n3) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var rr = (function(t2) {
    function n2(e2, n3) {
      var r2 = "Invalid targetIndex specified: targetIndex=" + e2 + " must be less than Count=" + n3;
      return t2.call(this, r2) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var ir = (function(t2) {
    function n2(e2, n3) {
      var r2 = "Failed to " + n3 + " at targetIndex=" + e2 + " due to corrupt page tree: It is likely that one or more 'Count' entries are invalid";
      return t2.call(this, r2) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var or = (function(t2) {
    function n2(e2, n3, r2) {
      var i2 = "index should be at least " + n3 + " and at most " + r2 + ", but was actually " + e2;
      return t2.call(this, i2) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var ar = (function(t2) {
    function n2() {
      return t2.call(this, "Attempted to set invalid field value") || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var sr = (function(t2) {
    function n2() {
      return t2.call(this, "Attempted to select multiple values for single-select field") || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var hr = (function(t2) {
    function n2(e2) {
      var n3 = "No /DA (default appearance) entry found for field: " + e2;
      return t2.call(this, n3) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var lr = (function(t2) {
    function n2(e2) {
      var n3 = "No Tf operator found for DA of field: " + e2;
      return t2.call(this, n3) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var ur = (function(t2) {
    function n2(e2, n3) {
      var r2 = "Failed to parse number (line:" + e2.line + " col:" + e2.column + " offset=" + e2.offset + '): "' + n3 + '"';
      return t2.call(this, r2) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var cr = (function(t2) {
    function n2(e2, n3) {
      var r2 = "Failed to parse PDF document (line:" + e2.line + " col:" + e2.column + " offset=" + e2.offset + "): " + n3;
      return t2.call(this, r2) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var dr = (function(t2) {
    function n2(e2, n3, r2) {
      var i2 = "Expected next byte to be " + n3 + " but it was actually " + r2;
      return t2.call(this, e2, i2) || this;
    }
    return e(n2, t2), n2;
  })(cr);
  var fr = (function(t2) {
    function n2(e2, n3) {
      var r2 = "Failed to parse PDF object starting with the following byte: " + n3;
      return t2.call(this, e2, r2) || this;
    }
    return e(n2, t2), n2;
  })(cr);
  var pr = (function(t2) {
    function n2(e2) {
      return t2.call(this, e2, "Failed to parse invalid PDF object") || this;
    }
    return e(n2, t2), n2;
  })(cr);
  var gr = (function(t2) {
    function n2(e2) {
      return t2.call(this, e2, "Failed to parse PDF stream") || this;
    }
    return e(n2, t2), n2;
  })(cr);
  var vr = (function(t2) {
    function n2(e2) {
      return t2.call(this, e2, "Failed to parse PDF literal string due to unbalanced parenthesis") || this;
    }
    return e(n2, t2), n2;
  })(cr);
  var yr = (function(t2) {
    function n2(e2) {
      return t2.call(this, e2, "Parser stalled") || this;
    }
    return e(n2, t2), n2;
  })(cr);
  var mr = (function(t2) {
    function n2(e2) {
      return t2.call(this, e2, "No PDF header found") || this;
    }
    return e(n2, t2), n2;
  })(cr);
  var br = (function(t2) {
    function n2(e2, n3) {
      var r2 = "Did not find expected keyword '" + V(n3) + "'";
      return t2.call(this, e2, r2) || this;
    }
    return e(n2, t2), n2;
  })(cr);
  !(function(t2) {
    t2[t2.Null = 0] = "Null", t2[t2.Backspace = 8] = "Backspace", t2[t2.Tab = 9] = "Tab", t2[t2.Newline = 10] = "Newline", t2[t2.FormFeed = 12] = "FormFeed", t2[t2.CarriageReturn = 13] = "CarriageReturn", t2[t2.Space = 32] = "Space", t2[t2.ExclamationPoint = 33] = "ExclamationPoint", t2[t2.Hash = 35] = "Hash", t2[t2.Percent = 37] = "Percent", t2[t2.LeftParen = 40] = "LeftParen", t2[t2.RightParen = 41] = "RightParen", t2[t2.Plus = 43] = "Plus", t2[t2.Minus = 45] = "Minus", t2[t2.Dash = 45] = "Dash", t2[t2.Period = 46] = "Period", t2[t2.ForwardSlash = 47] = "ForwardSlash", t2[t2.Zero = 48] = "Zero", t2[t2.One = 49] = "One", t2[t2.Two = 50] = "Two", t2[t2.Three = 51] = "Three", t2[t2.Four = 52] = "Four", t2[t2.Five = 53] = "Five", t2[t2.Six = 54] = "Six", t2[t2.Seven = 55] = "Seven", t2[t2.Eight = 56] = "Eight", t2[t2.Nine = 57] = "Nine", t2[t2.LessThan = 60] = "LessThan", t2[t2.GreaterThan = 62] = "GreaterThan", t2[t2.A = 65] = "A", t2[t2.D = 68] = "D", t2[t2.E = 69] = "E", t2[t2.F = 70] = "F", t2[t2.O = 79] = "O", t2[t2.P = 80] = "P", t2[t2.R = 82] = "R", t2[t2.LeftSquareBracket = 91] = "LeftSquareBracket", t2[t2.BackSlash = 92] = "BackSlash", t2[t2.RightSquareBracket = 93] = "RightSquareBracket", t2[t2.a = 97] = "a", t2[t2.b = 98] = "b", t2[t2.d = 100] = "d", t2[t2.e = 101] = "e", t2[t2.f = 102] = "f", t2[t2.i = 105] = "i", t2[t2.j = 106] = "j", t2[t2.l = 108] = "l", t2[t2.m = 109] = "m", t2[t2.n = 110] = "n", t2[t2.o = 111] = "o", t2[t2.r = 114] = "r", t2[t2.s = 115] = "s", t2[t2.t = 116] = "t", t2[t2.u = 117] = "u", t2[t2.x = 120] = "x", t2[t2.LeftCurly = 123] = "LeftCurly", t2[t2.RightCurly = 125] = "RightCurly", t2[t2.Tilde = 126] = "Tilde";
  })(Kn || (Kn = {}));
  var wr = Kn;
  var xr = gt((function(t2, e2) {
    var n2 = "undefined" != typeof Uint8Array && "undefined" != typeof Uint16Array && "undefined" != typeof Int32Array;
    function r2(t3, e3) {
      return Object.prototype.hasOwnProperty.call(t3, e3);
    }
    e2.assign = function(t3) {
      for (var e3 = Array.prototype.slice.call(arguments, 1); e3.length; ) {
        var n3 = e3.shift();
        if (n3) {
          if ("object" != typeof n3) throw new TypeError(n3 + "must be non-object");
          for (var i3 in n3) r2(n3, i3) && (t3[i3] = n3[i3]);
        }
      }
      return t3;
    }, e2.shrinkBuf = function(t3, e3) {
      return t3.length === e3 ? t3 : t3.subarray ? t3.subarray(0, e3) : (t3.length = e3, t3);
    };
    var i2 = { arraySet: function(t3, e3, n3, r3, i3) {
      if (e3.subarray && t3.subarray) t3.set(e3.subarray(n3, n3 + r3), i3);
      else for (var o3 = 0; o3 < r3; o3++) t3[i3 + o3] = e3[n3 + o3];
    }, flattenChunks: function(t3) {
      var e3, n3, r3, i3, o3, a2;
      for (r3 = 0, e3 = 0, n3 = t3.length; e3 < n3; e3++) r3 += t3[e3].length;
      for (a2 = new Uint8Array(r3), i3 = 0, e3 = 0, n3 = t3.length; e3 < n3; e3++) o3 = t3[e3], a2.set(o3, i3), i3 += o3.length;
      return a2;
    } }, o2 = { arraySet: function(t3, e3, n3, r3, i3) {
      for (var o3 = 0; o3 < r3; o3++) t3[i3 + o3] = e3[n3 + o3];
    }, flattenChunks: function(t3) {
      return [].concat.apply([], t3);
    } };
    e2.setTyped = function(t3) {
      t3 ? (e2.Buf8 = Uint8Array, e2.Buf16 = Uint16Array, e2.Buf32 = Int32Array, e2.assign(e2, i2)) : (e2.Buf8 = Array, e2.Buf16 = Array, e2.Buf32 = Array, e2.assign(e2, o2));
    }, e2.setTyped(n2);
  }));
  function kr(t2) {
    for (var e2 = t2.length; --e2 >= 0; ) t2[e2] = 0;
  }
  var Sr = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  var Fr = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  var Cr = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 7];
  var Ar = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  var zr = new Array(576);
  kr(zr);
  var Tr = new Array(60);
  kr(Tr);
  var Or = new Array(512);
  kr(Or);
  var Rr = new Array(256);
  kr(Rr);
  var Br = new Array(29);
  kr(Br);
  var Nr;
  var Pr;
  var Dr;
  var jr = new Array(30);
  function Er(t2, e2, n2, r2, i2) {
    this.static_tree = t2, this.extra_bits = e2, this.extra_base = n2, this.elems = r2, this.max_length = i2, this.has_stree = t2 && t2.length;
  }
  function Ir(t2, e2) {
    this.dyn_tree = t2, this.max_code = 0, this.stat_desc = e2;
  }
  function Mr(t2) {
    return t2 < 256 ? Or[t2] : Or[256 + (t2 >>> 7)];
  }
  function Ur(t2, e2) {
    t2.pending_buf[t2.pending++] = 255 & e2, t2.pending_buf[t2.pending++] = e2 >>> 8 & 255;
  }
  function Vr(t2, e2, n2) {
    t2.bi_valid > 16 - n2 ? (t2.bi_buf |= e2 << t2.bi_valid & 65535, Ur(t2, t2.bi_buf), t2.bi_buf = e2 >> 16 - t2.bi_valid, t2.bi_valid += n2 - 16) : (t2.bi_buf |= e2 << t2.bi_valid & 65535, t2.bi_valid += n2);
  }
  function Wr(t2, e2, n2) {
    Vr(t2, n2[2 * e2], n2[2 * e2 + 1]);
  }
  function qr(t2, e2) {
    var n2 = 0;
    do {
      n2 |= 1 & t2, t2 >>>= 1, n2 <<= 1;
    } while (--e2 > 0);
    return n2 >>> 1;
  }
  function Kr(t2, e2, n2) {
    var r2, i2, o2 = new Array(16), a2 = 0;
    for (r2 = 1; r2 <= 15; r2++) o2[r2] = a2 = a2 + n2[r2 - 1] << 1;
    for (i2 = 0; i2 <= e2; i2++) {
      var s2 = t2[2 * i2 + 1];
      0 !== s2 && (t2[2 * i2] = qr(o2[s2]++, s2));
    }
  }
  function Lr(t2) {
    var e2;
    for (e2 = 0; e2 < 286; e2++) t2.dyn_ltree[2 * e2] = 0;
    for (e2 = 0; e2 < 30; e2++) t2.dyn_dtree[2 * e2] = 0;
    for (e2 = 0; e2 < 19; e2++) t2.bl_tree[2 * e2] = 0;
    t2.dyn_ltree[512] = 1, t2.opt_len = t2.static_len = 0, t2.last_lit = t2.matches = 0;
  }
  function Gr(t2) {
    t2.bi_valid > 8 ? Ur(t2, t2.bi_buf) : t2.bi_valid > 0 && (t2.pending_buf[t2.pending++] = t2.bi_buf), t2.bi_buf = 0, t2.bi_valid = 0;
  }
  function Hr(t2, e2, n2, r2) {
    var i2 = 2 * e2, o2 = 2 * n2;
    return t2[i2] < t2[o2] || t2[i2] === t2[o2] && r2[e2] <= r2[n2];
  }
  function _r(t2, e2, n2) {
    for (var r2 = t2.heap[n2], i2 = n2 << 1; i2 <= t2.heap_len && (i2 < t2.heap_len && Hr(e2, t2.heap[i2 + 1], t2.heap[i2], t2.depth) && i2++, !Hr(e2, r2, t2.heap[i2], t2.depth)); ) t2.heap[n2] = t2.heap[i2], n2 = i2, i2 <<= 1;
    t2.heap[n2] = r2;
  }
  function Xr(t2, e2, n2) {
    var r2, i2, o2, a2, s2 = 0;
    if (0 !== t2.last_lit) do {
      r2 = t2.pending_buf[t2.d_buf + 2 * s2] << 8 | t2.pending_buf[t2.d_buf + 2 * s2 + 1], i2 = t2.pending_buf[t2.l_buf + s2], s2++, 0 === r2 ? Wr(t2, i2, e2) : (Wr(t2, (o2 = Rr[i2]) + 256 + 1, e2), 0 !== (a2 = Sr[o2]) && Vr(t2, i2 -= Br[o2], a2), Wr(t2, o2 = Mr(--r2), n2), 0 !== (a2 = Fr[o2]) && Vr(t2, r2 -= jr[o2], a2));
    } while (s2 < t2.last_lit);
    Wr(t2, 256, e2);
  }
  function Zr(t2, e2) {
    var n2, r2, i2, o2 = e2.dyn_tree, a2 = e2.stat_desc.static_tree, s2 = e2.stat_desc.has_stree, h2 = e2.stat_desc.elems, l2 = -1;
    for (t2.heap_len = 0, t2.heap_max = 573, n2 = 0; n2 < h2; n2++) 0 !== o2[2 * n2] ? (t2.heap[++t2.heap_len] = l2 = n2, t2.depth[n2] = 0) : o2[2 * n2 + 1] = 0;
    for (; t2.heap_len < 2; ) o2[2 * (i2 = t2.heap[++t2.heap_len] = l2 < 2 ? ++l2 : 0)] = 1, t2.depth[i2] = 0, t2.opt_len--, s2 && (t2.static_len -= a2[2 * i2 + 1]);
    for (e2.max_code = l2, n2 = t2.heap_len >> 1; n2 >= 1; n2--) _r(t2, o2, n2);
    i2 = h2;
    do {
      n2 = t2.heap[1], t2.heap[1] = t2.heap[t2.heap_len--], _r(t2, o2, 1), r2 = t2.heap[1], t2.heap[--t2.heap_max] = n2, t2.heap[--t2.heap_max] = r2, o2[2 * i2] = o2[2 * n2] + o2[2 * r2], t2.depth[i2] = (t2.depth[n2] >= t2.depth[r2] ? t2.depth[n2] : t2.depth[r2]) + 1, o2[2 * n2 + 1] = o2[2 * r2 + 1] = i2, t2.heap[1] = i2++, _r(t2, o2, 1);
    } while (t2.heap_len >= 2);
    t2.heap[--t2.heap_max] = t2.heap[1], (function(t3, e3) {
      var n3, r3, i3, o3, a3, s3, h3 = e3.dyn_tree, l3 = e3.max_code, u2 = e3.stat_desc.static_tree, c2 = e3.stat_desc.has_stree, d2 = e3.stat_desc.extra_bits, f2 = e3.stat_desc.extra_base, p2 = e3.stat_desc.max_length, g2 = 0;
      for (o3 = 0; o3 <= 15; o3++) t3.bl_count[o3] = 0;
      for (h3[2 * t3.heap[t3.heap_max] + 1] = 0, n3 = t3.heap_max + 1; n3 < 573; n3++) (o3 = h3[2 * h3[2 * (r3 = t3.heap[n3]) + 1] + 1] + 1) > p2 && (o3 = p2, g2++), h3[2 * r3 + 1] = o3, r3 > l3 || (t3.bl_count[o3]++, a3 = 0, r3 >= f2 && (a3 = d2[r3 - f2]), s3 = h3[2 * r3], t3.opt_len += s3 * (o3 + a3), c2 && (t3.static_len += s3 * (u2[2 * r3 + 1] + a3)));
      if (0 !== g2) {
        do {
          for (o3 = p2 - 1; 0 === t3.bl_count[o3]; ) o3--;
          t3.bl_count[o3]--, t3.bl_count[o3 + 1] += 2, t3.bl_count[p2]--, g2 -= 2;
        } while (g2 > 0);
        for (o3 = p2; 0 !== o3; o3--) for (r3 = t3.bl_count[o3]; 0 !== r3; ) (i3 = t3.heap[--n3]) > l3 || (h3[2 * i3 + 1] !== o3 && (t3.opt_len += (o3 - h3[2 * i3 + 1]) * h3[2 * i3], h3[2 * i3 + 1] = o3), r3--);
      }
    })(t2, e2), Kr(o2, l2, t2.bl_count);
  }
  function Yr(t2, e2, n2) {
    var r2, i2, o2 = -1, a2 = e2[1], s2 = 0, h2 = 7, l2 = 4;
    for (0 === a2 && (h2 = 138, l2 = 3), e2[2 * (n2 + 1) + 1] = 65535, r2 = 0; r2 <= n2; r2++) i2 = a2, a2 = e2[2 * (r2 + 1) + 1], ++s2 < h2 && i2 === a2 || (s2 < l2 ? t2.bl_tree[2 * i2] += s2 : 0 !== i2 ? (i2 !== o2 && t2.bl_tree[2 * i2]++, t2.bl_tree[32]++) : s2 <= 10 ? t2.bl_tree[34]++ : t2.bl_tree[36]++, s2 = 0, o2 = i2, 0 === a2 ? (h2 = 138, l2 = 3) : i2 === a2 ? (h2 = 6, l2 = 3) : (h2 = 7, l2 = 4));
  }
  function Jr(t2, e2, n2) {
    var r2, i2, o2 = -1, a2 = e2[1], s2 = 0, h2 = 7, l2 = 4;
    for (0 === a2 && (h2 = 138, l2 = 3), r2 = 0; r2 <= n2; r2++) if (i2 = a2, a2 = e2[2 * (r2 + 1) + 1], !(++s2 < h2 && i2 === a2)) {
      if (s2 < l2) do {
        Wr(t2, i2, t2.bl_tree);
      } while (0 != --s2);
      else 0 !== i2 ? (i2 !== o2 && (Wr(t2, i2, t2.bl_tree), s2--), Wr(t2, 16, t2.bl_tree), Vr(t2, s2 - 3, 2)) : s2 <= 10 ? (Wr(t2, 17, t2.bl_tree), Vr(t2, s2 - 3, 3)) : (Wr(t2, 18, t2.bl_tree), Vr(t2, s2 - 11, 7));
      s2 = 0, o2 = i2, 0 === a2 ? (h2 = 138, l2 = 3) : i2 === a2 ? (h2 = 6, l2 = 3) : (h2 = 7, l2 = 4);
    }
  }
  kr(jr);
  var Qr = false;
  function $r(t2, e2, n2, r2) {
    Vr(t2, 0 + (r2 ? 1 : 0), 3), (function(t3, e3, n3, r3) {
      Gr(t3), r3 && (Ur(t3, n3), Ur(t3, ~n3)), xr.arraySet(t3.pending_buf, t3.window, e3, n3, t3.pending), t3.pending += n3;
    })(t2, e2, n2, true);
  }
  var ti = { _tr_init: function(t2) {
    Qr || (!(function() {
      var t3, e2, n2, r2, i2, o2 = new Array(16);
      for (n2 = 0, r2 = 0; r2 < 28; r2++) for (Br[r2] = n2, t3 = 0; t3 < 1 << Sr[r2]; t3++) Rr[n2++] = r2;
      for (Rr[n2 - 1] = r2, i2 = 0, r2 = 0; r2 < 16; r2++) for (jr[r2] = i2, t3 = 0; t3 < 1 << Fr[r2]; t3++) Or[i2++] = r2;
      for (i2 >>= 7; r2 < 30; r2++) for (jr[r2] = i2 << 7, t3 = 0; t3 < 1 << Fr[r2] - 7; t3++) Or[256 + i2++] = r2;
      for (e2 = 0; e2 <= 15; e2++) o2[e2] = 0;
      for (t3 = 0; t3 <= 143; ) zr[2 * t3 + 1] = 8, t3++, o2[8]++;
      for (; t3 <= 255; ) zr[2 * t3 + 1] = 9, t3++, o2[9]++;
      for (; t3 <= 279; ) zr[2 * t3 + 1] = 7, t3++, o2[7]++;
      for (; t3 <= 287; ) zr[2 * t3 + 1] = 8, t3++, o2[8]++;
      for (Kr(zr, 287, o2), t3 = 0; t3 < 30; t3++) Tr[2 * t3 + 1] = 5, Tr[2 * t3] = qr(t3, 5);
      Nr = new Er(zr, Sr, 257, 286, 15), Pr = new Er(Tr, Fr, 0, 30, 15), Dr = new Er(new Array(0), Cr, 0, 19, 7);
    })(), Qr = true), t2.l_desc = new Ir(t2.dyn_ltree, Nr), t2.d_desc = new Ir(t2.dyn_dtree, Pr), t2.bl_desc = new Ir(t2.bl_tree, Dr), t2.bi_buf = 0, t2.bi_valid = 0, Lr(t2);
  }, _tr_stored_block: $r, _tr_flush_block: function(t2, e2, n2, r2) {
    var i2, o2, a2 = 0;
    t2.level > 0 ? (2 === t2.strm.data_type && (t2.strm.data_type = (function(t3) {
      var e3, n3 = 4093624447;
      for (e3 = 0; e3 <= 31; e3++, n3 >>>= 1) if (1 & n3 && 0 !== t3.dyn_ltree[2 * e3]) return 0;
      if (0 !== t3.dyn_ltree[18] || 0 !== t3.dyn_ltree[20] || 0 !== t3.dyn_ltree[26]) return 1;
      for (e3 = 32; e3 < 256; e3++) if (0 !== t3.dyn_ltree[2 * e3]) return 1;
      return 0;
    })(t2)), Zr(t2, t2.l_desc), Zr(t2, t2.d_desc), a2 = (function(t3) {
      var e3;
      for (Yr(t3, t3.dyn_ltree, t3.l_desc.max_code), Yr(t3, t3.dyn_dtree, t3.d_desc.max_code), Zr(t3, t3.bl_desc), e3 = 18; e3 >= 3 && 0 === t3.bl_tree[2 * Ar[e3] + 1]; e3--) ;
      return t3.opt_len += 3 * (e3 + 1) + 5 + 5 + 4, e3;
    })(t2), i2 = t2.opt_len + 3 + 7 >>> 3, (o2 = t2.static_len + 3 + 7 >>> 3) <= i2 && (i2 = o2)) : i2 = o2 = n2 + 5, n2 + 4 <= i2 && -1 !== e2 ? $r(t2, e2, n2, r2) : 4 === t2.strategy || o2 === i2 ? (Vr(t2, 2 + (r2 ? 1 : 0), 3), Xr(t2, zr, Tr)) : (Vr(t2, 4 + (r2 ? 1 : 0), 3), (function(t3, e3, n3, r3) {
      var i3;
      for (Vr(t3, e3 - 257, 5), Vr(t3, n3 - 1, 5), Vr(t3, r3 - 4, 4), i3 = 0; i3 < r3; i3++) Vr(t3, t3.bl_tree[2 * Ar[i3] + 1], 3);
      Jr(t3, t3.dyn_ltree, e3 - 1), Jr(t3, t3.dyn_dtree, n3 - 1);
    })(t2, t2.l_desc.max_code + 1, t2.d_desc.max_code + 1, a2 + 1), Xr(t2, t2.dyn_ltree, t2.dyn_dtree)), Lr(t2), r2 && Gr(t2);
  }, _tr_tally: function(t2, e2, n2) {
    return t2.pending_buf[t2.d_buf + 2 * t2.last_lit] = e2 >>> 8 & 255, t2.pending_buf[t2.d_buf + 2 * t2.last_lit + 1] = 255 & e2, t2.pending_buf[t2.l_buf + t2.last_lit] = 255 & n2, t2.last_lit++, 0 === e2 ? t2.dyn_ltree[2 * n2]++ : (t2.matches++, e2--, t2.dyn_ltree[2 * (Rr[n2] + 256 + 1)]++, t2.dyn_dtree[2 * Mr(e2)]++), t2.last_lit === t2.lit_bufsize - 1;
  }, _tr_align: function(t2) {
    Vr(t2, 2, 3), Wr(t2, 256, zr), (function(t3) {
      16 === t3.bi_valid ? (Ur(t3, t3.bi_buf), t3.bi_buf = 0, t3.bi_valid = 0) : t3.bi_valid >= 8 && (t3.pending_buf[t3.pending++] = 255 & t3.bi_buf, t3.bi_buf >>= 8, t3.bi_valid -= 8);
    })(t2);
  } };
  var ei = function(t2, e2, n2, r2) {
    for (var i2 = 65535 & t2 | 0, o2 = t2 >>> 16 & 65535 | 0, a2 = 0; 0 !== n2; ) {
      n2 -= a2 = n2 > 2e3 ? 2e3 : n2;
      do {
        o2 = o2 + (i2 = i2 + e2[r2++] | 0) | 0;
      } while (--a2);
      i2 %= 65521, o2 %= 65521;
    }
    return i2 | o2 << 16 | 0;
  };
  var ni = (function() {
    for (var t2, e2 = [], n2 = 0; n2 < 256; n2++) {
      t2 = n2;
      for (var r2 = 0; r2 < 8; r2++) t2 = 1 & t2 ? 3988292384 ^ t2 >>> 1 : t2 >>> 1;
      e2[n2] = t2;
    }
    return e2;
  })();
  var ri;
  var ii = function(t2, e2, n2, r2) {
    var i2 = ni, o2 = r2 + n2;
    t2 ^= -1;
    for (var a2 = r2; a2 < o2; a2++) t2 = t2 >>> 8 ^ i2[255 & (t2 ^ e2[a2])];
    return -1 ^ t2;
  };
  var oi = { 2: "need dictionary", 1: "stream end", 0: "", "-1": "file error", "-2": "stream error", "-3": "data error", "-4": "insufficient memory", "-5": "buffer error", "-6": "incompatible version" };
  function ai(t2, e2) {
    return t2.msg = oi[e2], e2;
  }
  function si(t2) {
    return (t2 << 1) - (t2 > 4 ? 9 : 0);
  }
  function hi(t2) {
    for (var e2 = t2.length; --e2 >= 0; ) t2[e2] = 0;
  }
  function li(t2) {
    var e2 = t2.state, n2 = e2.pending;
    n2 > t2.avail_out && (n2 = t2.avail_out), 0 !== n2 && (xr.arraySet(t2.output, e2.pending_buf, e2.pending_out, n2, t2.next_out), t2.next_out += n2, e2.pending_out += n2, t2.total_out += n2, t2.avail_out -= n2, e2.pending -= n2, 0 === e2.pending && (e2.pending_out = 0));
  }
  function ui(t2, e2) {
    ti._tr_flush_block(t2, t2.block_start >= 0 ? t2.block_start : -1, t2.strstart - t2.block_start, e2), t2.block_start = t2.strstart, li(t2.strm);
  }
  function ci(t2, e2) {
    t2.pending_buf[t2.pending++] = e2;
  }
  function di(t2, e2) {
    t2.pending_buf[t2.pending++] = e2 >>> 8 & 255, t2.pending_buf[t2.pending++] = 255 & e2;
  }
  function fi(t2, e2, n2, r2) {
    var i2 = t2.avail_in;
    return i2 > r2 && (i2 = r2), 0 === i2 ? 0 : (t2.avail_in -= i2, xr.arraySet(e2, t2.input, t2.next_in, i2, n2), 1 === t2.state.wrap ? t2.adler = ei(t2.adler, e2, i2, n2) : 2 === t2.state.wrap && (t2.adler = ii(t2.adler, e2, i2, n2)), t2.next_in += i2, t2.total_in += i2, i2);
  }
  function pi(t2, e2) {
    var n2, r2, i2 = t2.max_chain_length, o2 = t2.strstart, a2 = t2.prev_length, s2 = t2.nice_match, h2 = t2.strstart > t2.w_size - 262 ? t2.strstart - (t2.w_size - 262) : 0, l2 = t2.window, u2 = t2.w_mask, c2 = t2.prev, d2 = t2.strstart + 258, f2 = l2[o2 + a2 - 1], p2 = l2[o2 + a2];
    t2.prev_length >= t2.good_match && (i2 >>= 2), s2 > t2.lookahead && (s2 = t2.lookahead);
    do {
      if (l2[(n2 = e2) + a2] === p2 && l2[n2 + a2 - 1] === f2 && l2[n2] === l2[o2] && l2[++n2] === l2[o2 + 1]) {
        o2 += 2, n2++;
        do {
        } while (l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && o2 < d2);
        if (r2 = 258 - (d2 - o2), o2 = d2 - 258, r2 > a2) {
          if (t2.match_start = e2, a2 = r2, r2 >= s2) break;
          f2 = l2[o2 + a2 - 1], p2 = l2[o2 + a2];
        }
      }
    } while ((e2 = c2[e2 & u2]) > h2 && 0 != --i2);
    return a2 <= t2.lookahead ? a2 : t2.lookahead;
  }
  function gi(t2) {
    var e2, n2, r2, i2, o2, a2 = t2.w_size;
    do {
      if (i2 = t2.window_size - t2.lookahead - t2.strstart, t2.strstart >= a2 + (a2 - 262)) {
        xr.arraySet(t2.window, t2.window, a2, a2, 0), t2.match_start -= a2, t2.strstart -= a2, t2.block_start -= a2, e2 = n2 = t2.hash_size;
        do {
          r2 = t2.head[--e2], t2.head[e2] = r2 >= a2 ? r2 - a2 : 0;
        } while (--n2);
        e2 = n2 = a2;
        do {
          r2 = t2.prev[--e2], t2.prev[e2] = r2 >= a2 ? r2 - a2 : 0;
        } while (--n2);
        i2 += a2;
      }
      if (0 === t2.strm.avail_in) break;
      if (n2 = fi(t2.strm, t2.window, t2.strstart + t2.lookahead, i2), t2.lookahead += n2, t2.lookahead + t2.insert >= 3) for (o2 = t2.strstart - t2.insert, t2.ins_h = t2.window[o2], t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[o2 + 1]) & t2.hash_mask; t2.insert && (t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[o2 + 3 - 1]) & t2.hash_mask, t2.prev[o2 & t2.w_mask] = t2.head[t2.ins_h], t2.head[t2.ins_h] = o2, o2++, t2.insert--, !(t2.lookahead + t2.insert < 3)); ) ;
    } while (t2.lookahead < 262 && 0 !== t2.strm.avail_in);
  }
  function vi(t2, e2) {
    for (var n2, r2; ; ) {
      if (t2.lookahead < 262) {
        if (gi(t2), t2.lookahead < 262 && 0 === e2) return 1;
        if (0 === t2.lookahead) break;
      }
      if (n2 = 0, t2.lookahead >= 3 && (t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[t2.strstart + 3 - 1]) & t2.hash_mask, n2 = t2.prev[t2.strstart & t2.w_mask] = t2.head[t2.ins_h], t2.head[t2.ins_h] = t2.strstart), 0 !== n2 && t2.strstart - n2 <= t2.w_size - 262 && (t2.match_length = pi(t2, n2)), t2.match_length >= 3) if (r2 = ti._tr_tally(t2, t2.strstart - t2.match_start, t2.match_length - 3), t2.lookahead -= t2.match_length, t2.match_length <= t2.max_lazy_match && t2.lookahead >= 3) {
        t2.match_length--;
        do {
          t2.strstart++, t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[t2.strstart + 3 - 1]) & t2.hash_mask, n2 = t2.prev[t2.strstart & t2.w_mask] = t2.head[t2.ins_h], t2.head[t2.ins_h] = t2.strstart;
        } while (0 != --t2.match_length);
        t2.strstart++;
      } else t2.strstart += t2.match_length, t2.match_length = 0, t2.ins_h = t2.window[t2.strstart], t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[t2.strstart + 1]) & t2.hash_mask;
      else r2 = ti._tr_tally(t2, 0, t2.window[t2.strstart]), t2.lookahead--, t2.strstart++;
      if (r2 && (ui(t2, false), 0 === t2.strm.avail_out)) return 1;
    }
    return t2.insert = t2.strstart < 2 ? t2.strstart : 2, 4 === e2 ? (ui(t2, true), 0 === t2.strm.avail_out ? 3 : 4) : t2.last_lit && (ui(t2, false), 0 === t2.strm.avail_out) ? 1 : 2;
  }
  function yi(t2, e2) {
    for (var n2, r2, i2; ; ) {
      if (t2.lookahead < 262) {
        if (gi(t2), t2.lookahead < 262 && 0 === e2) return 1;
        if (0 === t2.lookahead) break;
      }
      if (n2 = 0, t2.lookahead >= 3 && (t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[t2.strstart + 3 - 1]) & t2.hash_mask, n2 = t2.prev[t2.strstart & t2.w_mask] = t2.head[t2.ins_h], t2.head[t2.ins_h] = t2.strstart), t2.prev_length = t2.match_length, t2.prev_match = t2.match_start, t2.match_length = 2, 0 !== n2 && t2.prev_length < t2.max_lazy_match && t2.strstart - n2 <= t2.w_size - 262 && (t2.match_length = pi(t2, n2), t2.match_length <= 5 && (1 === t2.strategy || 3 === t2.match_length && t2.strstart - t2.match_start > 4096) && (t2.match_length = 2)), t2.prev_length >= 3 && t2.match_length <= t2.prev_length) {
        i2 = t2.strstart + t2.lookahead - 3, r2 = ti._tr_tally(t2, t2.strstart - 1 - t2.prev_match, t2.prev_length - 3), t2.lookahead -= t2.prev_length - 1, t2.prev_length -= 2;
        do {
          ++t2.strstart <= i2 && (t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[t2.strstart + 3 - 1]) & t2.hash_mask, n2 = t2.prev[t2.strstart & t2.w_mask] = t2.head[t2.ins_h], t2.head[t2.ins_h] = t2.strstart);
        } while (0 != --t2.prev_length);
        if (t2.match_available = 0, t2.match_length = 2, t2.strstart++, r2 && (ui(t2, false), 0 === t2.strm.avail_out)) return 1;
      } else if (t2.match_available) {
        if ((r2 = ti._tr_tally(t2, 0, t2.window[t2.strstart - 1])) && ui(t2, false), t2.strstart++, t2.lookahead--, 0 === t2.strm.avail_out) return 1;
      } else t2.match_available = 1, t2.strstart++, t2.lookahead--;
    }
    return t2.match_available && (r2 = ti._tr_tally(t2, 0, t2.window[t2.strstart - 1]), t2.match_available = 0), t2.insert = t2.strstart < 2 ? t2.strstart : 2, 4 === e2 ? (ui(t2, true), 0 === t2.strm.avail_out ? 3 : 4) : t2.last_lit && (ui(t2, false), 0 === t2.strm.avail_out) ? 1 : 2;
  }
  function mi(t2, e2, n2, r2, i2) {
    this.good_length = t2, this.max_lazy = e2, this.nice_length = n2, this.max_chain = r2, this.func = i2;
  }
  function bi() {
    this.strm = null, this.status = 0, this.pending_buf = null, this.pending_buf_size = 0, this.pending_out = 0, this.pending = 0, this.wrap = 0, this.gzhead = null, this.gzindex = 0, this.method = 8, this.last_flush = -1, this.w_size = 0, this.w_bits = 0, this.w_mask = 0, this.window = null, this.window_size = 0, this.prev = null, this.head = null, this.ins_h = 0, this.hash_size = 0, this.hash_bits = 0, this.hash_mask = 0, this.hash_shift = 0, this.block_start = 0, this.match_length = 0, this.prev_match = 0, this.match_available = 0, this.strstart = 0, this.match_start = 0, this.lookahead = 0, this.prev_length = 0, this.max_chain_length = 0, this.max_lazy_match = 0, this.level = 0, this.strategy = 0, this.good_match = 0, this.nice_match = 0, this.dyn_ltree = new xr.Buf16(1146), this.dyn_dtree = new xr.Buf16(122), this.bl_tree = new xr.Buf16(78), hi(this.dyn_ltree), hi(this.dyn_dtree), hi(this.bl_tree), this.l_desc = null, this.d_desc = null, this.bl_desc = null, this.bl_count = new xr.Buf16(16), this.heap = new xr.Buf16(573), hi(this.heap), this.heap_len = 0, this.heap_max = 0, this.depth = new xr.Buf16(573), hi(this.depth), this.l_buf = 0, this.lit_bufsize = 0, this.last_lit = 0, this.d_buf = 0, this.opt_len = 0, this.static_len = 0, this.matches = 0, this.insert = 0, this.bi_buf = 0, this.bi_valid = 0;
  }
  function wi(t2) {
    var e2;
    return t2 && t2.state ? (t2.total_in = t2.total_out = 0, t2.data_type = 2, (e2 = t2.state).pending = 0, e2.pending_out = 0, e2.wrap < 0 && (e2.wrap = -e2.wrap), e2.status = e2.wrap ? 42 : 113, t2.adler = 2 === e2.wrap ? 0 : 1, e2.last_flush = 0, ti._tr_init(e2), 0) : ai(t2, -2);
  }
  function xi(t2) {
    var e2, n2 = wi(t2);
    return 0 === n2 && ((e2 = t2.state).window_size = 2 * e2.w_size, hi(e2.head), e2.max_lazy_match = ri[e2.level].max_lazy, e2.good_match = ri[e2.level].good_length, e2.nice_match = ri[e2.level].nice_length, e2.max_chain_length = ri[e2.level].max_chain, e2.strstart = 0, e2.block_start = 0, e2.lookahead = 0, e2.insert = 0, e2.match_length = e2.prev_length = 2, e2.match_available = 0, e2.ins_h = 0), n2;
  }
  function ki(t2, e2, n2, r2, i2, o2) {
    if (!t2) return -2;
    var a2 = 1;
    if (-1 === e2 && (e2 = 6), r2 < 0 ? (a2 = 0, r2 = -r2) : r2 > 15 && (a2 = 2, r2 -= 16), i2 < 1 || i2 > 9 || 8 !== n2 || r2 < 8 || r2 > 15 || e2 < 0 || e2 > 9 || o2 < 0 || o2 > 4) return ai(t2, -2);
    8 === r2 && (r2 = 9);
    var s2 = new bi();
    return t2.state = s2, s2.strm = t2, s2.wrap = a2, s2.gzhead = null, s2.w_bits = r2, s2.w_size = 1 << s2.w_bits, s2.w_mask = s2.w_size - 1, s2.hash_bits = i2 + 7, s2.hash_size = 1 << s2.hash_bits, s2.hash_mask = s2.hash_size - 1, s2.hash_shift = ~~((s2.hash_bits + 3 - 1) / 3), s2.window = new xr.Buf8(2 * s2.w_size), s2.head = new xr.Buf16(s2.hash_size), s2.prev = new xr.Buf16(s2.w_size), s2.lit_bufsize = 1 << i2 + 6, s2.pending_buf_size = 4 * s2.lit_bufsize, s2.pending_buf = new xr.Buf8(s2.pending_buf_size), s2.d_buf = 1 * s2.lit_bufsize, s2.l_buf = 3 * s2.lit_bufsize, s2.level = e2, s2.strategy = o2, s2.method = n2, xi(t2);
  }
  ri = [new mi(0, 0, 0, 0, (function(t2, e2) {
    var n2 = 65535;
    for (n2 > t2.pending_buf_size - 5 && (n2 = t2.pending_buf_size - 5); ; ) {
      if (t2.lookahead <= 1) {
        if (gi(t2), 0 === t2.lookahead && 0 === e2) return 1;
        if (0 === t2.lookahead) break;
      }
      t2.strstart += t2.lookahead, t2.lookahead = 0;
      var r2 = t2.block_start + n2;
      if ((0 === t2.strstart || t2.strstart >= r2) && (t2.lookahead = t2.strstart - r2, t2.strstart = r2, ui(t2, false), 0 === t2.strm.avail_out)) return 1;
      if (t2.strstart - t2.block_start >= t2.w_size - 262 && (ui(t2, false), 0 === t2.strm.avail_out)) return 1;
    }
    return t2.insert = 0, 4 === e2 ? (ui(t2, true), 0 === t2.strm.avail_out ? 3 : 4) : (t2.strstart > t2.block_start && (ui(t2, false), t2.strm.avail_out), 1);
  })), new mi(4, 4, 8, 4, vi), new mi(4, 5, 16, 8, vi), new mi(4, 6, 32, 32, vi), new mi(4, 4, 16, 16, yi), new mi(8, 16, 32, 32, yi), new mi(8, 16, 128, 128, yi), new mi(8, 32, 128, 256, yi), new mi(32, 128, 258, 1024, yi), new mi(32, 258, 258, 4096, yi)];
  var Si = { deflateInit: function(t2, e2) {
    return ki(t2, e2, 8, 15, 8, 0);
  }, deflateInit2: ki, deflateReset: xi, deflateResetKeep: wi, deflateSetHeader: function(t2, e2) {
    return t2 && t2.state ? 2 !== t2.state.wrap ? -2 : (t2.state.gzhead = e2, 0) : -2;
  }, deflate: function(t2, e2) {
    var n2, r2, i2, o2;
    if (!t2 || !t2.state || e2 > 5 || e2 < 0) return t2 ? ai(t2, -2) : -2;
    if (r2 = t2.state, !t2.output || !t2.input && 0 !== t2.avail_in || 666 === r2.status && 4 !== e2) return ai(t2, 0 === t2.avail_out ? -5 : -2);
    if (r2.strm = t2, n2 = r2.last_flush, r2.last_flush = e2, 42 === r2.status) if (2 === r2.wrap) t2.adler = 0, ci(r2, 31), ci(r2, 139), ci(r2, 8), r2.gzhead ? (ci(r2, (r2.gzhead.text ? 1 : 0) + (r2.gzhead.hcrc ? 2 : 0) + (r2.gzhead.extra ? 4 : 0) + (r2.gzhead.name ? 8 : 0) + (r2.gzhead.comment ? 16 : 0)), ci(r2, 255 & r2.gzhead.time), ci(r2, r2.gzhead.time >> 8 & 255), ci(r2, r2.gzhead.time >> 16 & 255), ci(r2, r2.gzhead.time >> 24 & 255), ci(r2, 9 === r2.level ? 2 : r2.strategy >= 2 || r2.level < 2 ? 4 : 0), ci(r2, 255 & r2.gzhead.os), r2.gzhead.extra && r2.gzhead.extra.length && (ci(r2, 255 & r2.gzhead.extra.length), ci(r2, r2.gzhead.extra.length >> 8 & 255)), r2.gzhead.hcrc && (t2.adler = ii(t2.adler, r2.pending_buf, r2.pending, 0)), r2.gzindex = 0, r2.status = 69) : (ci(r2, 0), ci(r2, 0), ci(r2, 0), ci(r2, 0), ci(r2, 0), ci(r2, 9 === r2.level ? 2 : r2.strategy >= 2 || r2.level < 2 ? 4 : 0), ci(r2, 3), r2.status = 113);
    else {
      var a2 = 8 + (r2.w_bits - 8 << 4) << 8;
      a2 |= (r2.strategy >= 2 || r2.level < 2 ? 0 : r2.level < 6 ? 1 : 6 === r2.level ? 2 : 3) << 6, 0 !== r2.strstart && (a2 |= 32), a2 += 31 - a2 % 31, r2.status = 113, di(r2, a2), 0 !== r2.strstart && (di(r2, t2.adler >>> 16), di(r2, 65535 & t2.adler)), t2.adler = 1;
    }
    if (69 === r2.status) if (r2.gzhead.extra) {
      for (i2 = r2.pending; r2.gzindex < (65535 & r2.gzhead.extra.length) && (r2.pending !== r2.pending_buf_size || (r2.gzhead.hcrc && r2.pending > i2 && (t2.adler = ii(t2.adler, r2.pending_buf, r2.pending - i2, i2)), li(t2), i2 = r2.pending, r2.pending !== r2.pending_buf_size)); ) ci(r2, 255 & r2.gzhead.extra[r2.gzindex]), r2.gzindex++;
      r2.gzhead.hcrc && r2.pending > i2 && (t2.adler = ii(t2.adler, r2.pending_buf, r2.pending - i2, i2)), r2.gzindex === r2.gzhead.extra.length && (r2.gzindex = 0, r2.status = 73);
    } else r2.status = 73;
    if (73 === r2.status) if (r2.gzhead.name) {
      i2 = r2.pending;
      do {
        if (r2.pending === r2.pending_buf_size && (r2.gzhead.hcrc && r2.pending > i2 && (t2.adler = ii(t2.adler, r2.pending_buf, r2.pending - i2, i2)), li(t2), i2 = r2.pending, r2.pending === r2.pending_buf_size)) {
          o2 = 1;
          break;
        }
        o2 = r2.gzindex < r2.gzhead.name.length ? 255 & r2.gzhead.name.charCodeAt(r2.gzindex++) : 0, ci(r2, o2);
      } while (0 !== o2);
      r2.gzhead.hcrc && r2.pending > i2 && (t2.adler = ii(t2.adler, r2.pending_buf, r2.pending - i2, i2)), 0 === o2 && (r2.gzindex = 0, r2.status = 91);
    } else r2.status = 91;
    if (91 === r2.status) if (r2.gzhead.comment) {
      i2 = r2.pending;
      do {
        if (r2.pending === r2.pending_buf_size && (r2.gzhead.hcrc && r2.pending > i2 && (t2.adler = ii(t2.adler, r2.pending_buf, r2.pending - i2, i2)), li(t2), i2 = r2.pending, r2.pending === r2.pending_buf_size)) {
          o2 = 1;
          break;
        }
        o2 = r2.gzindex < r2.gzhead.comment.length ? 255 & r2.gzhead.comment.charCodeAt(r2.gzindex++) : 0, ci(r2, o2);
      } while (0 !== o2);
      r2.gzhead.hcrc && r2.pending > i2 && (t2.adler = ii(t2.adler, r2.pending_buf, r2.pending - i2, i2)), 0 === o2 && (r2.status = 103);
    } else r2.status = 103;
    if (103 === r2.status && (r2.gzhead.hcrc ? (r2.pending + 2 > r2.pending_buf_size && li(t2), r2.pending + 2 <= r2.pending_buf_size && (ci(r2, 255 & t2.adler), ci(r2, t2.adler >> 8 & 255), t2.adler = 0, r2.status = 113)) : r2.status = 113), 0 !== r2.pending) {
      if (li(t2), 0 === t2.avail_out) return r2.last_flush = -1, 0;
    } else if (0 === t2.avail_in && si(e2) <= si(n2) && 4 !== e2) return ai(t2, -5);
    if (666 === r2.status && 0 !== t2.avail_in) return ai(t2, -5);
    if (0 !== t2.avail_in || 0 !== r2.lookahead || 0 !== e2 && 666 !== r2.status) {
      var s2 = 2 === r2.strategy ? (function(t3, e3) {
        for (var n3; ; ) {
          if (0 === t3.lookahead && (gi(t3), 0 === t3.lookahead)) {
            if (0 === e3) return 1;
            break;
          }
          if (t3.match_length = 0, n3 = ti._tr_tally(t3, 0, t3.window[t3.strstart]), t3.lookahead--, t3.strstart++, n3 && (ui(t3, false), 0 === t3.strm.avail_out)) return 1;
        }
        return t3.insert = 0, 4 === e3 ? (ui(t3, true), 0 === t3.strm.avail_out ? 3 : 4) : t3.last_lit && (ui(t3, false), 0 === t3.strm.avail_out) ? 1 : 2;
      })(r2, e2) : 3 === r2.strategy ? (function(t3, e3) {
        for (var n3, r3, i3, o3, a3 = t3.window; ; ) {
          if (t3.lookahead <= 258) {
            if (gi(t3), t3.lookahead <= 258 && 0 === e3) return 1;
            if (0 === t3.lookahead) break;
          }
          if (t3.match_length = 0, t3.lookahead >= 3 && t3.strstart > 0 && (r3 = a3[i3 = t3.strstart - 1]) === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3]) {
            o3 = t3.strstart + 258;
            do {
            } while (r3 === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3] && i3 < o3);
            t3.match_length = 258 - (o3 - i3), t3.match_length > t3.lookahead && (t3.match_length = t3.lookahead);
          }
          if (t3.match_length >= 3 ? (n3 = ti._tr_tally(t3, 1, t3.match_length - 3), t3.lookahead -= t3.match_length, t3.strstart += t3.match_length, t3.match_length = 0) : (n3 = ti._tr_tally(t3, 0, t3.window[t3.strstart]), t3.lookahead--, t3.strstart++), n3 && (ui(t3, false), 0 === t3.strm.avail_out)) return 1;
        }
        return t3.insert = 0, 4 === e3 ? (ui(t3, true), 0 === t3.strm.avail_out ? 3 : 4) : t3.last_lit && (ui(t3, false), 0 === t3.strm.avail_out) ? 1 : 2;
      })(r2, e2) : ri[r2.level].func(r2, e2);
      if (3 !== s2 && 4 !== s2 || (r2.status = 666), 1 === s2 || 3 === s2) return 0 === t2.avail_out && (r2.last_flush = -1), 0;
      if (2 === s2 && (1 === e2 ? ti._tr_align(r2) : 5 !== e2 && (ti._tr_stored_block(r2, 0, 0, false), 3 === e2 && (hi(r2.head), 0 === r2.lookahead && (r2.strstart = 0, r2.block_start = 0, r2.insert = 0))), li(t2), 0 === t2.avail_out)) return r2.last_flush = -1, 0;
    }
    return 4 !== e2 ? 0 : r2.wrap <= 0 ? 1 : (2 === r2.wrap ? (ci(r2, 255 & t2.adler), ci(r2, t2.adler >> 8 & 255), ci(r2, t2.adler >> 16 & 255), ci(r2, t2.adler >> 24 & 255), ci(r2, 255 & t2.total_in), ci(r2, t2.total_in >> 8 & 255), ci(r2, t2.total_in >> 16 & 255), ci(r2, t2.total_in >> 24 & 255)) : (di(r2, t2.adler >>> 16), di(r2, 65535 & t2.adler)), li(t2), r2.wrap > 0 && (r2.wrap = -r2.wrap), 0 !== r2.pending ? 0 : 1);
  }, deflateEnd: function(t2) {
    var e2;
    return t2 && t2.state ? 42 !== (e2 = t2.state.status) && 69 !== e2 && 73 !== e2 && 91 !== e2 && 103 !== e2 && 113 !== e2 && 666 !== e2 ? ai(t2, -2) : (t2.state = null, 113 === e2 ? ai(t2, -3) : 0) : -2;
  }, deflateSetDictionary: function(t2, e2) {
    var n2, r2, i2, o2, a2, s2, h2, l2, u2 = e2.length;
    if (!t2 || !t2.state) return -2;
    if (2 === (o2 = (n2 = t2.state).wrap) || 1 === o2 && 42 !== n2.status || n2.lookahead) return -2;
    for (1 === o2 && (t2.adler = ei(t2.adler, e2, u2, 0)), n2.wrap = 0, u2 >= n2.w_size && (0 === o2 && (hi(n2.head), n2.strstart = 0, n2.block_start = 0, n2.insert = 0), l2 = new xr.Buf8(n2.w_size), xr.arraySet(l2, e2, u2 - n2.w_size, n2.w_size, 0), e2 = l2, u2 = n2.w_size), a2 = t2.avail_in, s2 = t2.next_in, h2 = t2.input, t2.avail_in = u2, t2.next_in = 0, t2.input = e2, gi(n2); n2.lookahead >= 3; ) {
      r2 = n2.strstart, i2 = n2.lookahead - 2;
      do {
        n2.ins_h = (n2.ins_h << n2.hash_shift ^ n2.window[r2 + 3 - 1]) & n2.hash_mask, n2.prev[r2 & n2.w_mask] = n2.head[n2.ins_h], n2.head[n2.ins_h] = r2, r2++;
      } while (--i2);
      n2.strstart = r2, n2.lookahead = 2, gi(n2);
    }
    return n2.strstart += n2.lookahead, n2.block_start = n2.strstart, n2.insert = n2.lookahead, n2.lookahead = 0, n2.match_length = n2.prev_length = 2, n2.match_available = 0, t2.next_in = s2, t2.input = h2, t2.avail_in = a2, n2.wrap = o2, 0;
  }, deflateInfo: "pako deflate (from Nodeca project)" };
  var Fi = true;
  var Ci = true;
  try {
    String.fromCharCode.apply(null, [0]);
  } catch (t2) {
    Fi = false;
  }
  try {
    String.fromCharCode.apply(null, new Uint8Array(1));
  } catch (t2) {
    Ci = false;
  }
  for (Ai = new xr.Buf8(256), zi = 0; zi < 256; zi++) Ai[zi] = zi >= 252 ? 6 : zi >= 248 ? 5 : zi >= 240 ? 4 : zi >= 224 ? 3 : zi >= 192 ? 2 : 1;
  var Ai;
  var zi;
  Ai[254] = Ai[254] = 1;
  function Ti(t2, e2) {
    if (e2 < 65534 && (t2.subarray && Ci || !t2.subarray && Fi)) return String.fromCharCode.apply(null, xr.shrinkBuf(t2, e2));
    for (var n2 = "", r2 = 0; r2 < e2; r2++) n2 += String.fromCharCode(t2[r2]);
    return n2;
  }
  var Oi = function(t2) {
    var e2, n2, r2, i2, o2, a2 = t2.length, s2 = 0;
    for (i2 = 0; i2 < a2; i2++) 55296 == (64512 & (n2 = t2.charCodeAt(i2))) && i2 + 1 < a2 && 56320 == (64512 & (r2 = t2.charCodeAt(i2 + 1))) && (n2 = 65536 + (n2 - 55296 << 10) + (r2 - 56320), i2++), s2 += n2 < 128 ? 1 : n2 < 2048 ? 2 : n2 < 65536 ? 3 : 4;
    for (e2 = new xr.Buf8(s2), o2 = 0, i2 = 0; o2 < s2; i2++) 55296 == (64512 & (n2 = t2.charCodeAt(i2))) && i2 + 1 < a2 && 56320 == (64512 & (r2 = t2.charCodeAt(i2 + 1))) && (n2 = 65536 + (n2 - 55296 << 10) + (r2 - 56320), i2++), n2 < 128 ? e2[o2++] = n2 : n2 < 2048 ? (e2[o2++] = 192 | n2 >>> 6, e2[o2++] = 128 | 63 & n2) : n2 < 65536 ? (e2[o2++] = 224 | n2 >>> 12, e2[o2++] = 128 | n2 >>> 6 & 63, e2[o2++] = 128 | 63 & n2) : (e2[o2++] = 240 | n2 >>> 18, e2[o2++] = 128 | n2 >>> 12 & 63, e2[o2++] = 128 | n2 >>> 6 & 63, e2[o2++] = 128 | 63 & n2);
    return e2;
  };
  var Ri = function(t2) {
    return Ti(t2, t2.length);
  };
  var Bi = function(t2) {
    for (var e2 = new xr.Buf8(t2.length), n2 = 0, r2 = e2.length; n2 < r2; n2++) e2[n2] = t2.charCodeAt(n2);
    return e2;
  };
  var Ni = function(t2, e2) {
    var n2, r2, i2, o2, a2 = e2 || t2.length, s2 = new Array(2 * a2);
    for (r2 = 0, n2 = 0; n2 < a2; ) if ((i2 = t2[n2++]) < 128) s2[r2++] = i2;
    else if ((o2 = Ai[i2]) > 4) s2[r2++] = 65533, n2 += o2 - 1;
    else {
      for (i2 &= 2 === o2 ? 31 : 3 === o2 ? 15 : 7; o2 > 1 && n2 < a2; ) i2 = i2 << 6 | 63 & t2[n2++], o2--;
      o2 > 1 ? s2[r2++] = 65533 : i2 < 65536 ? s2[r2++] = i2 : (i2 -= 65536, s2[r2++] = 55296 | i2 >> 10 & 1023, s2[r2++] = 56320 | 1023 & i2);
    }
    return Ti(s2, r2);
  };
  var Pi = function(t2, e2) {
    var n2;
    for ((e2 = e2 || t2.length) > t2.length && (e2 = t2.length), n2 = e2 - 1; n2 >= 0 && 128 == (192 & t2[n2]); ) n2--;
    return n2 < 0 || 0 === n2 ? e2 : n2 + Ai[t2[n2]] > e2 ? n2 : e2;
  };
  var Di = function() {
    this.input = null, this.next_in = 0, this.avail_in = 0, this.total_in = 0, this.output = null, this.next_out = 0, this.avail_out = 0, this.total_out = 0, this.msg = "", this.state = null, this.data_type = 2, this.adler = 0;
  };
  var ji = Object.prototype.toString;
  function Ei(t2) {
    if (!(this instanceof Ei)) return new Ei(t2);
    this.options = xr.assign({ level: -1, method: 8, chunkSize: 16384, windowBits: 15, memLevel: 8, strategy: 0, to: "" }, t2 || {});
    var e2 = this.options;
    e2.raw && e2.windowBits > 0 ? e2.windowBits = -e2.windowBits : e2.gzip && e2.windowBits > 0 && e2.windowBits < 16 && (e2.windowBits += 16), this.err = 0, this.msg = "", this.ended = false, this.chunks = [], this.strm = new Di(), this.strm.avail_out = 0;
    var n2 = Si.deflateInit2(this.strm, e2.level, e2.method, e2.windowBits, e2.memLevel, e2.strategy);
    if (0 !== n2) throw new Error(oi[n2]);
    if (e2.header && Si.deflateSetHeader(this.strm, e2.header), e2.dictionary) {
      var r2;
      if (r2 = "string" == typeof e2.dictionary ? Oi(e2.dictionary) : "[object ArrayBuffer]" === ji.call(e2.dictionary) ? new Uint8Array(e2.dictionary) : e2.dictionary, 0 !== (n2 = Si.deflateSetDictionary(this.strm, r2))) throw new Error(oi[n2]);
      this._dict_set = true;
    }
  }
  function Ii(t2, e2) {
    var n2 = new Ei(e2);
    if (n2.push(t2, true), n2.err) throw n2.msg || oi[n2.err];
    return n2.result;
  }
  Ei.prototype.push = function(t2, e2) {
    var n2, r2, i2 = this.strm, o2 = this.options.chunkSize;
    if (this.ended) return false;
    r2 = e2 === ~~e2 ? e2 : true === e2 ? 4 : 0, "string" == typeof t2 ? i2.input = Oi(t2) : "[object ArrayBuffer]" === ji.call(t2) ? i2.input = new Uint8Array(t2) : i2.input = t2, i2.next_in = 0, i2.avail_in = i2.input.length;
    do {
      if (0 === i2.avail_out && (i2.output = new xr.Buf8(o2), i2.next_out = 0, i2.avail_out = o2), 1 !== (n2 = Si.deflate(i2, r2)) && 0 !== n2) return this.onEnd(n2), this.ended = true, false;
      0 !== i2.avail_out && (0 !== i2.avail_in || 4 !== r2 && 2 !== r2) || ("string" === this.options.to ? this.onData(Ri(xr.shrinkBuf(i2.output, i2.next_out))) : this.onData(xr.shrinkBuf(i2.output, i2.next_out)));
    } while ((i2.avail_in > 0 || 0 === i2.avail_out) && 1 !== n2);
    return 4 === r2 ? (n2 = Si.deflateEnd(this.strm), this.onEnd(n2), this.ended = true, 0 === n2) : 2 !== r2 || (this.onEnd(0), i2.avail_out = 0, true);
  }, Ei.prototype.onData = function(t2) {
    this.chunks.push(t2);
  }, Ei.prototype.onEnd = function(t2) {
    0 === t2 && ("string" === this.options.to ? this.result = this.chunks.join("") : this.result = xr.flattenChunks(this.chunks)), this.chunks = [], this.err = t2, this.msg = this.strm.msg;
  };
  var Mi = { Deflate: Ei, deflate: Ii, deflateRaw: function(t2, e2) {
    return (e2 = e2 || {}).raw = true, Ii(t2, e2);
  }, gzip: function(t2, e2) {
    return (e2 = e2 || {}).gzip = true, Ii(t2, e2);
  } };
  var Ui = function(t2, e2) {
    var n2, r2, i2, o2, a2, s2, h2, l2, u2, c2, d2, f2, p2, g2, v2, y2, m2, b2, w2, x2, k, S2, F2, C2, A;
    n2 = t2.state, r2 = t2.next_in, C2 = t2.input, i2 = r2 + (t2.avail_in - 5), o2 = t2.next_out, A = t2.output, a2 = o2 - (e2 - t2.avail_out), s2 = o2 + (t2.avail_out - 257), h2 = n2.dmax, l2 = n2.wsize, u2 = n2.whave, c2 = n2.wnext, d2 = n2.window, f2 = n2.hold, p2 = n2.bits, g2 = n2.lencode, v2 = n2.distcode, y2 = (1 << n2.lenbits) - 1, m2 = (1 << n2.distbits) - 1;
    t: do {
      p2 < 15 && (f2 += C2[r2++] << p2, p2 += 8, f2 += C2[r2++] << p2, p2 += 8), b2 = g2[f2 & y2];
      e: for (; ; ) {
        if (f2 >>>= w2 = b2 >>> 24, p2 -= w2, 0 === (w2 = b2 >>> 16 & 255)) A[o2++] = 65535 & b2;
        else {
          if (!(16 & w2)) {
            if (0 == (64 & w2)) {
              b2 = g2[(65535 & b2) + (f2 & (1 << w2) - 1)];
              continue e;
            }
            if (32 & w2) {
              n2.mode = 12;
              break t;
            }
            t2.msg = "invalid literal/length code", n2.mode = 30;
            break t;
          }
          x2 = 65535 & b2, (w2 &= 15) && (p2 < w2 && (f2 += C2[r2++] << p2, p2 += 8), x2 += f2 & (1 << w2) - 1, f2 >>>= w2, p2 -= w2), p2 < 15 && (f2 += C2[r2++] << p2, p2 += 8, f2 += C2[r2++] << p2, p2 += 8), b2 = v2[f2 & m2];
          n: for (; ; ) {
            if (f2 >>>= w2 = b2 >>> 24, p2 -= w2, !(16 & (w2 = b2 >>> 16 & 255))) {
              if (0 == (64 & w2)) {
                b2 = v2[(65535 & b2) + (f2 & (1 << w2) - 1)];
                continue n;
              }
              t2.msg = "invalid distance code", n2.mode = 30;
              break t;
            }
            if (k = 65535 & b2, p2 < (w2 &= 15) && (f2 += C2[r2++] << p2, (p2 += 8) < w2 && (f2 += C2[r2++] << p2, p2 += 8)), (k += f2 & (1 << w2) - 1) > h2) {
              t2.msg = "invalid distance too far back", n2.mode = 30;
              break t;
            }
            if (f2 >>>= w2, p2 -= w2, k > (w2 = o2 - a2)) {
              if ((w2 = k - w2) > u2 && n2.sane) {
                t2.msg = "invalid distance too far back", n2.mode = 30;
                break t;
              }
              if (S2 = 0, F2 = d2, 0 === c2) {
                if (S2 += l2 - w2, w2 < x2) {
                  x2 -= w2;
                  do {
                    A[o2++] = d2[S2++];
                  } while (--w2);
                  S2 = o2 - k, F2 = A;
                }
              } else if (c2 < w2) {
                if (S2 += l2 + c2 - w2, (w2 -= c2) < x2) {
                  x2 -= w2;
                  do {
                    A[o2++] = d2[S2++];
                  } while (--w2);
                  if (S2 = 0, c2 < x2) {
                    x2 -= w2 = c2;
                    do {
                      A[o2++] = d2[S2++];
                    } while (--w2);
                    S2 = o2 - k, F2 = A;
                  }
                }
              } else if (S2 += c2 - w2, w2 < x2) {
                x2 -= w2;
                do {
                  A[o2++] = d2[S2++];
                } while (--w2);
                S2 = o2 - k, F2 = A;
              }
              for (; x2 > 2; ) A[o2++] = F2[S2++], A[o2++] = F2[S2++], A[o2++] = F2[S2++], x2 -= 3;
              x2 && (A[o2++] = F2[S2++], x2 > 1 && (A[o2++] = F2[S2++]));
            } else {
              S2 = o2 - k;
              do {
                A[o2++] = A[S2++], A[o2++] = A[S2++], A[o2++] = A[S2++], x2 -= 3;
              } while (x2 > 2);
              x2 && (A[o2++] = A[S2++], x2 > 1 && (A[o2++] = A[S2++]));
            }
            break;
          }
        }
        break;
      }
    } while (r2 < i2 && o2 < s2);
    r2 -= x2 = p2 >> 3, f2 &= (1 << (p2 -= x2 << 3)) - 1, t2.next_in = r2, t2.next_out = o2, t2.avail_in = r2 < i2 ? i2 - r2 + 5 : 5 - (r2 - i2), t2.avail_out = o2 < s2 ? s2 - o2 + 257 : 257 - (o2 - s2), n2.hold = f2, n2.bits = p2;
  };
  var Vi = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258, 0, 0];
  var Wi = [16, 16, 16, 16, 16, 16, 16, 16, 17, 17, 17, 17, 18, 18, 18, 18, 19, 19, 19, 19, 20, 20, 20, 20, 21, 21, 21, 21, 16, 72, 78];
  var qi = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577, 0, 0];
  var Ki = [16, 16, 16, 16, 17, 17, 18, 18, 19, 19, 20, 20, 21, 21, 22, 22, 23, 23, 24, 24, 25, 25, 26, 26, 27, 27, 28, 28, 29, 29, 64, 64];
  var Li = function(t2, e2, n2, r2, i2, o2, a2, s2) {
    var h2, l2, u2, c2, d2, f2, p2, g2, v2, y2 = s2.bits, m2 = 0, b2 = 0, w2 = 0, x2 = 0, k = 0, S2 = 0, F2 = 0, C2 = 0, A = 0, z2 = 0, T2 = null, O2 = 0, R2 = new xr.Buf16(16), B2 = new xr.Buf16(16), N2 = null, P2 = 0;
    for (m2 = 0; m2 <= 15; m2++) R2[m2] = 0;
    for (b2 = 0; b2 < r2; b2++) R2[e2[n2 + b2]]++;
    for (k = y2, x2 = 15; x2 >= 1 && 0 === R2[x2]; x2--) ;
    if (k > x2 && (k = x2), 0 === x2) return i2[o2++] = 20971520, i2[o2++] = 20971520, s2.bits = 1, 0;
    for (w2 = 1; w2 < x2 && 0 === R2[w2]; w2++) ;
    for (k < w2 && (k = w2), C2 = 1, m2 = 1; m2 <= 15; m2++) if (C2 <<= 1, (C2 -= R2[m2]) < 0) return -1;
    if (C2 > 0 && (0 === t2 || 1 !== x2)) return -1;
    for (B2[1] = 0, m2 = 1; m2 < 15; m2++) B2[m2 + 1] = B2[m2] + R2[m2];
    for (b2 = 0; b2 < r2; b2++) 0 !== e2[n2 + b2] && (a2[B2[e2[n2 + b2]]++] = b2);
    if (0 === t2 ? (T2 = N2 = a2, f2 = 19) : 1 === t2 ? (T2 = Vi, O2 -= 257, N2 = Wi, P2 -= 257, f2 = 256) : (T2 = qi, N2 = Ki, f2 = -1), z2 = 0, b2 = 0, m2 = w2, d2 = o2, S2 = k, F2 = 0, u2 = -1, c2 = (A = 1 << k) - 1, 1 === t2 && A > 852 || 2 === t2 && A > 592) return 1;
    for (; ; ) {
      p2 = m2 - F2, a2[b2] < f2 ? (g2 = 0, v2 = a2[b2]) : a2[b2] > f2 ? (g2 = N2[P2 + a2[b2]], v2 = T2[O2 + a2[b2]]) : (g2 = 96, v2 = 0), h2 = 1 << m2 - F2, w2 = l2 = 1 << S2;
      do {
        i2[d2 + (z2 >> F2) + (l2 -= h2)] = p2 << 24 | g2 << 16 | v2 | 0;
      } while (0 !== l2);
      for (h2 = 1 << m2 - 1; z2 & h2; ) h2 >>= 1;
      if (0 !== h2 ? (z2 &= h2 - 1, z2 += h2) : z2 = 0, b2++, 0 == --R2[m2]) {
        if (m2 === x2) break;
        m2 = e2[n2 + a2[b2]];
      }
      if (m2 > k && (z2 & c2) !== u2) {
        for (0 === F2 && (F2 = k), d2 += w2, C2 = 1 << (S2 = m2 - F2); S2 + F2 < x2 && !((C2 -= R2[S2 + F2]) <= 0); ) S2++, C2 <<= 1;
        if (A += 1 << S2, 1 === t2 && A > 852 || 2 === t2 && A > 592) return 1;
        i2[u2 = z2 & c2] = k << 24 | S2 << 16 | d2 - o2 | 0;
      }
    }
    return 0 !== z2 && (i2[d2 + z2] = m2 - F2 << 24 | 64 << 16 | 0), s2.bits = k, 0;
  };
  function Gi(t2) {
    return (t2 >>> 24 & 255) + (t2 >>> 8 & 65280) + ((65280 & t2) << 8) + ((255 & t2) << 24);
  }
  function Hi() {
    this.mode = 0, this.last = false, this.wrap = 0, this.havedict = false, this.flags = 0, this.dmax = 0, this.check = 0, this.total = 0, this.head = null, this.wbits = 0, this.wsize = 0, this.whave = 0, this.wnext = 0, this.window = null, this.hold = 0, this.bits = 0, this.length = 0, this.offset = 0, this.extra = 0, this.lencode = null, this.distcode = null, this.lenbits = 0, this.distbits = 0, this.ncode = 0, this.nlen = 0, this.ndist = 0, this.have = 0, this.next = null, this.lens = new xr.Buf16(320), this.work = new xr.Buf16(288), this.lendyn = null, this.distdyn = null, this.sane = 0, this.back = 0, this.was = 0;
  }
  function _i(t2) {
    var e2;
    return t2 && t2.state ? (e2 = t2.state, t2.total_in = t2.total_out = e2.total = 0, t2.msg = "", e2.wrap && (t2.adler = 1 & e2.wrap), e2.mode = 1, e2.last = 0, e2.havedict = 0, e2.dmax = 32768, e2.head = null, e2.hold = 0, e2.bits = 0, e2.lencode = e2.lendyn = new xr.Buf32(852), e2.distcode = e2.distdyn = new xr.Buf32(592), e2.sane = 1, e2.back = -1, 0) : -2;
  }
  function Xi(t2) {
    var e2;
    return t2 && t2.state ? ((e2 = t2.state).wsize = 0, e2.whave = 0, e2.wnext = 0, _i(t2)) : -2;
  }
  function Zi(t2, e2) {
    var n2, r2;
    return t2 && t2.state ? (r2 = t2.state, e2 < 0 ? (n2 = 0, e2 = -e2) : (n2 = 1 + (e2 >> 4), e2 < 48 && (e2 &= 15)), e2 && (e2 < 8 || e2 > 15) ? -2 : (null !== r2.window && r2.wbits !== e2 && (r2.window = null), r2.wrap = n2, r2.wbits = e2, Xi(t2))) : -2;
  }
  function Yi(t2, e2) {
    var n2, r2;
    return t2 ? (r2 = new Hi(), t2.state = r2, r2.window = null, 0 !== (n2 = Zi(t2, e2)) && (t2.state = null), n2) : -2;
  }
  var Ji;
  var Qi;
  var $i = true;
  function to(t2) {
    if ($i) {
      var e2;
      for (Ji = new xr.Buf32(512), Qi = new xr.Buf32(32), e2 = 0; e2 < 144; ) t2.lens[e2++] = 8;
      for (; e2 < 256; ) t2.lens[e2++] = 9;
      for (; e2 < 280; ) t2.lens[e2++] = 7;
      for (; e2 < 288; ) t2.lens[e2++] = 8;
      for (Li(1, t2.lens, 0, 288, Ji, 0, t2.work, { bits: 9 }), e2 = 0; e2 < 32; ) t2.lens[e2++] = 5;
      Li(2, t2.lens, 0, 32, Qi, 0, t2.work, { bits: 5 }), $i = false;
    }
    t2.lencode = Ji, t2.lenbits = 9, t2.distcode = Qi, t2.distbits = 5;
  }
  function eo(t2, e2, n2, r2) {
    var i2, o2 = t2.state;
    return null === o2.window && (o2.wsize = 1 << o2.wbits, o2.wnext = 0, o2.whave = 0, o2.window = new xr.Buf8(o2.wsize)), r2 >= o2.wsize ? (xr.arraySet(o2.window, e2, n2 - o2.wsize, o2.wsize, 0), o2.wnext = 0, o2.whave = o2.wsize) : ((i2 = o2.wsize - o2.wnext) > r2 && (i2 = r2), xr.arraySet(o2.window, e2, n2 - r2, i2, o2.wnext), (r2 -= i2) ? (xr.arraySet(o2.window, e2, n2 - r2, r2, 0), o2.wnext = r2, o2.whave = o2.wsize) : (o2.wnext += i2, o2.wnext === o2.wsize && (o2.wnext = 0), o2.whave < o2.wsize && (o2.whave += i2))), 0;
  }
  var no = { inflateReset: Xi, inflateReset2: Zi, inflateResetKeep: _i, inflateInit: function(t2) {
    return Yi(t2, 15);
  }, inflateInit2: Yi, inflate: function(t2, e2) {
    var n2, r2, i2, o2, a2, s2, h2, l2, u2, c2, d2, f2, p2, g2, v2, y2, m2, b2, w2, x2, k, S2, F2, C2, A = 0, z2 = new xr.Buf8(4), T2 = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
    if (!t2 || !t2.state || !t2.output || !t2.input && 0 !== t2.avail_in) return -2;
    12 === (n2 = t2.state).mode && (n2.mode = 13), a2 = t2.next_out, i2 = t2.output, h2 = t2.avail_out, o2 = t2.next_in, r2 = t2.input, s2 = t2.avail_in, l2 = n2.hold, u2 = n2.bits, c2 = s2, d2 = h2, S2 = 0;
    t: for (; ; ) switch (n2.mode) {
      case 1:
        if (0 === n2.wrap) {
          n2.mode = 13;
          break;
        }
        for (; u2 < 16; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        if (2 & n2.wrap && 35615 === l2) {
          n2.check = 0, z2[0] = 255 & l2, z2[1] = l2 >>> 8 & 255, n2.check = ii(n2.check, z2, 2, 0), l2 = 0, u2 = 0, n2.mode = 2;
          break;
        }
        if (n2.flags = 0, n2.head && (n2.head.done = false), !(1 & n2.wrap) || (((255 & l2) << 8) + (l2 >> 8)) % 31) {
          t2.msg = "incorrect header check", n2.mode = 30;
          break;
        }
        if (8 != (15 & l2)) {
          t2.msg = "unknown compression method", n2.mode = 30;
          break;
        }
        if (u2 -= 4, k = 8 + (15 & (l2 >>>= 4)), 0 === n2.wbits) n2.wbits = k;
        else if (k > n2.wbits) {
          t2.msg = "invalid window size", n2.mode = 30;
          break;
        }
        n2.dmax = 1 << k, t2.adler = n2.check = 1, n2.mode = 512 & l2 ? 10 : 12, l2 = 0, u2 = 0;
        break;
      case 2:
        for (; u2 < 16; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        if (n2.flags = l2, 8 != (255 & n2.flags)) {
          t2.msg = "unknown compression method", n2.mode = 30;
          break;
        }
        if (57344 & n2.flags) {
          t2.msg = "unknown header flags set", n2.mode = 30;
          break;
        }
        n2.head && (n2.head.text = l2 >> 8 & 1), 512 & n2.flags && (z2[0] = 255 & l2, z2[1] = l2 >>> 8 & 255, n2.check = ii(n2.check, z2, 2, 0)), l2 = 0, u2 = 0, n2.mode = 3;
      case 3:
        for (; u2 < 32; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        n2.head && (n2.head.time = l2), 512 & n2.flags && (z2[0] = 255 & l2, z2[1] = l2 >>> 8 & 255, z2[2] = l2 >>> 16 & 255, z2[3] = l2 >>> 24 & 255, n2.check = ii(n2.check, z2, 4, 0)), l2 = 0, u2 = 0, n2.mode = 4;
      case 4:
        for (; u2 < 16; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        n2.head && (n2.head.xflags = 255 & l2, n2.head.os = l2 >> 8), 512 & n2.flags && (z2[0] = 255 & l2, z2[1] = l2 >>> 8 & 255, n2.check = ii(n2.check, z2, 2, 0)), l2 = 0, u2 = 0, n2.mode = 5;
      case 5:
        if (1024 & n2.flags) {
          for (; u2 < 16; ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          n2.length = l2, n2.head && (n2.head.extra_len = l2), 512 & n2.flags && (z2[0] = 255 & l2, z2[1] = l2 >>> 8 & 255, n2.check = ii(n2.check, z2, 2, 0)), l2 = 0, u2 = 0;
        } else n2.head && (n2.head.extra = null);
        n2.mode = 6;
      case 6:
        if (1024 & n2.flags && ((f2 = n2.length) > s2 && (f2 = s2), f2 && (n2.head && (k = n2.head.extra_len - n2.length, n2.head.extra || (n2.head.extra = new Array(n2.head.extra_len)), xr.arraySet(n2.head.extra, r2, o2, f2, k)), 512 & n2.flags && (n2.check = ii(n2.check, r2, f2, o2)), s2 -= f2, o2 += f2, n2.length -= f2), n2.length)) break t;
        n2.length = 0, n2.mode = 7;
      case 7:
        if (2048 & n2.flags) {
          if (0 === s2) break t;
          f2 = 0;
          do {
            k = r2[o2 + f2++], n2.head && k && n2.length < 65536 && (n2.head.name += String.fromCharCode(k));
          } while (k && f2 < s2);
          if (512 & n2.flags && (n2.check = ii(n2.check, r2, f2, o2)), s2 -= f2, o2 += f2, k) break t;
        } else n2.head && (n2.head.name = null);
        n2.length = 0, n2.mode = 8;
      case 8:
        if (4096 & n2.flags) {
          if (0 === s2) break t;
          f2 = 0;
          do {
            k = r2[o2 + f2++], n2.head && k && n2.length < 65536 && (n2.head.comment += String.fromCharCode(k));
          } while (k && f2 < s2);
          if (512 & n2.flags && (n2.check = ii(n2.check, r2, f2, o2)), s2 -= f2, o2 += f2, k) break t;
        } else n2.head && (n2.head.comment = null);
        n2.mode = 9;
      case 9:
        if (512 & n2.flags) {
          for (; u2 < 16; ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          if (l2 !== (65535 & n2.check)) {
            t2.msg = "header crc mismatch", n2.mode = 30;
            break;
          }
          l2 = 0, u2 = 0;
        }
        n2.head && (n2.head.hcrc = n2.flags >> 9 & 1, n2.head.done = true), t2.adler = n2.check = 0, n2.mode = 12;
        break;
      case 10:
        for (; u2 < 32; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        t2.adler = n2.check = Gi(l2), l2 = 0, u2 = 0, n2.mode = 11;
      case 11:
        if (0 === n2.havedict) return t2.next_out = a2, t2.avail_out = h2, t2.next_in = o2, t2.avail_in = s2, n2.hold = l2, n2.bits = u2, 2;
        t2.adler = n2.check = 1, n2.mode = 12;
      case 12:
        if (5 === e2 || 6 === e2) break t;
      case 13:
        if (n2.last) {
          l2 >>>= 7 & u2, u2 -= 7 & u2, n2.mode = 27;
          break;
        }
        for (; u2 < 3; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        switch (n2.last = 1 & l2, u2 -= 1, 3 & (l2 >>>= 1)) {
          case 0:
            n2.mode = 14;
            break;
          case 1:
            if (to(n2), n2.mode = 20, 6 === e2) {
              l2 >>>= 2, u2 -= 2;
              break t;
            }
            break;
          case 2:
            n2.mode = 17;
            break;
          case 3:
            t2.msg = "invalid block type", n2.mode = 30;
        }
        l2 >>>= 2, u2 -= 2;
        break;
      case 14:
        for (l2 >>>= 7 & u2, u2 -= 7 & u2; u2 < 32; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        if ((65535 & l2) != (l2 >>> 16 ^ 65535)) {
          t2.msg = "invalid stored block lengths", n2.mode = 30;
          break;
        }
        if (n2.length = 65535 & l2, l2 = 0, u2 = 0, n2.mode = 15, 6 === e2) break t;
      case 15:
        n2.mode = 16;
      case 16:
        if (f2 = n2.length) {
          if (f2 > s2 && (f2 = s2), f2 > h2 && (f2 = h2), 0 === f2) break t;
          xr.arraySet(i2, r2, o2, f2, a2), s2 -= f2, o2 += f2, h2 -= f2, a2 += f2, n2.length -= f2;
          break;
        }
        n2.mode = 12;
        break;
      case 17:
        for (; u2 < 14; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        if (n2.nlen = 257 + (31 & l2), l2 >>>= 5, u2 -= 5, n2.ndist = 1 + (31 & l2), l2 >>>= 5, u2 -= 5, n2.ncode = 4 + (15 & l2), l2 >>>= 4, u2 -= 4, n2.nlen > 286 || n2.ndist > 30) {
          t2.msg = "too many length or distance symbols", n2.mode = 30;
          break;
        }
        n2.have = 0, n2.mode = 18;
      case 18:
        for (; n2.have < n2.ncode; ) {
          for (; u2 < 3; ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          n2.lens[T2[n2.have++]] = 7 & l2, l2 >>>= 3, u2 -= 3;
        }
        for (; n2.have < 19; ) n2.lens[T2[n2.have++]] = 0;
        if (n2.lencode = n2.lendyn, n2.lenbits = 7, F2 = { bits: n2.lenbits }, S2 = Li(0, n2.lens, 0, 19, n2.lencode, 0, n2.work, F2), n2.lenbits = F2.bits, S2) {
          t2.msg = "invalid code lengths set", n2.mode = 30;
          break;
        }
        n2.have = 0, n2.mode = 19;
      case 19:
        for (; n2.have < n2.nlen + n2.ndist; ) {
          for (; y2 = (A = n2.lencode[l2 & (1 << n2.lenbits) - 1]) >>> 16 & 255, m2 = 65535 & A, !((v2 = A >>> 24) <= u2); ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          if (m2 < 16) l2 >>>= v2, u2 -= v2, n2.lens[n2.have++] = m2;
          else {
            if (16 === m2) {
              for (C2 = v2 + 2; u2 < C2; ) {
                if (0 === s2) break t;
                s2--, l2 += r2[o2++] << u2, u2 += 8;
              }
              if (l2 >>>= v2, u2 -= v2, 0 === n2.have) {
                t2.msg = "invalid bit length repeat", n2.mode = 30;
                break;
              }
              k = n2.lens[n2.have - 1], f2 = 3 + (3 & l2), l2 >>>= 2, u2 -= 2;
            } else if (17 === m2) {
              for (C2 = v2 + 3; u2 < C2; ) {
                if (0 === s2) break t;
                s2--, l2 += r2[o2++] << u2, u2 += 8;
              }
              u2 -= v2, k = 0, f2 = 3 + (7 & (l2 >>>= v2)), l2 >>>= 3, u2 -= 3;
            } else {
              for (C2 = v2 + 7; u2 < C2; ) {
                if (0 === s2) break t;
                s2--, l2 += r2[o2++] << u2, u2 += 8;
              }
              u2 -= v2, k = 0, f2 = 11 + (127 & (l2 >>>= v2)), l2 >>>= 7, u2 -= 7;
            }
            if (n2.have + f2 > n2.nlen + n2.ndist) {
              t2.msg = "invalid bit length repeat", n2.mode = 30;
              break;
            }
            for (; f2--; ) n2.lens[n2.have++] = k;
          }
        }
        if (30 === n2.mode) break;
        if (0 === n2.lens[256]) {
          t2.msg = "invalid code -- missing end-of-block", n2.mode = 30;
          break;
        }
        if (n2.lenbits = 9, F2 = { bits: n2.lenbits }, S2 = Li(1, n2.lens, 0, n2.nlen, n2.lencode, 0, n2.work, F2), n2.lenbits = F2.bits, S2) {
          t2.msg = "invalid literal/lengths set", n2.mode = 30;
          break;
        }
        if (n2.distbits = 6, n2.distcode = n2.distdyn, F2 = { bits: n2.distbits }, S2 = Li(2, n2.lens, n2.nlen, n2.ndist, n2.distcode, 0, n2.work, F2), n2.distbits = F2.bits, S2) {
          t2.msg = "invalid distances set", n2.mode = 30;
          break;
        }
        if (n2.mode = 20, 6 === e2) break t;
      case 20:
        n2.mode = 21;
      case 21:
        if (s2 >= 6 && h2 >= 258) {
          t2.next_out = a2, t2.avail_out = h2, t2.next_in = o2, t2.avail_in = s2, n2.hold = l2, n2.bits = u2, Ui(t2, d2), a2 = t2.next_out, i2 = t2.output, h2 = t2.avail_out, o2 = t2.next_in, r2 = t2.input, s2 = t2.avail_in, l2 = n2.hold, u2 = n2.bits, 12 === n2.mode && (n2.back = -1);
          break;
        }
        for (n2.back = 0; y2 = (A = n2.lencode[l2 & (1 << n2.lenbits) - 1]) >>> 16 & 255, m2 = 65535 & A, !((v2 = A >>> 24) <= u2); ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        if (y2 && 0 == (240 & y2)) {
          for (b2 = v2, w2 = y2, x2 = m2; y2 = (A = n2.lencode[x2 + ((l2 & (1 << b2 + w2) - 1) >> b2)]) >>> 16 & 255, m2 = 65535 & A, !(b2 + (v2 = A >>> 24) <= u2); ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          l2 >>>= b2, u2 -= b2, n2.back += b2;
        }
        if (l2 >>>= v2, u2 -= v2, n2.back += v2, n2.length = m2, 0 === y2) {
          n2.mode = 26;
          break;
        }
        if (32 & y2) {
          n2.back = -1, n2.mode = 12;
          break;
        }
        if (64 & y2) {
          t2.msg = "invalid literal/length code", n2.mode = 30;
          break;
        }
        n2.extra = 15 & y2, n2.mode = 22;
      case 22:
        if (n2.extra) {
          for (C2 = n2.extra; u2 < C2; ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          n2.length += l2 & (1 << n2.extra) - 1, l2 >>>= n2.extra, u2 -= n2.extra, n2.back += n2.extra;
        }
        n2.was = n2.length, n2.mode = 23;
      case 23:
        for (; y2 = (A = n2.distcode[l2 & (1 << n2.distbits) - 1]) >>> 16 & 255, m2 = 65535 & A, !((v2 = A >>> 24) <= u2); ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        if (0 == (240 & y2)) {
          for (b2 = v2, w2 = y2, x2 = m2; y2 = (A = n2.distcode[x2 + ((l2 & (1 << b2 + w2) - 1) >> b2)]) >>> 16 & 255, m2 = 65535 & A, !(b2 + (v2 = A >>> 24) <= u2); ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          l2 >>>= b2, u2 -= b2, n2.back += b2;
        }
        if (l2 >>>= v2, u2 -= v2, n2.back += v2, 64 & y2) {
          t2.msg = "invalid distance code", n2.mode = 30;
          break;
        }
        n2.offset = m2, n2.extra = 15 & y2, n2.mode = 24;
      case 24:
        if (n2.extra) {
          for (C2 = n2.extra; u2 < C2; ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          n2.offset += l2 & (1 << n2.extra) - 1, l2 >>>= n2.extra, u2 -= n2.extra, n2.back += n2.extra;
        }
        if (n2.offset > n2.dmax) {
          t2.msg = "invalid distance too far back", n2.mode = 30;
          break;
        }
        n2.mode = 25;
      case 25:
        if (0 === h2) break t;
        if (f2 = d2 - h2, n2.offset > f2) {
          if ((f2 = n2.offset - f2) > n2.whave && n2.sane) {
            t2.msg = "invalid distance too far back", n2.mode = 30;
            break;
          }
          f2 > n2.wnext ? (f2 -= n2.wnext, p2 = n2.wsize - f2) : p2 = n2.wnext - f2, f2 > n2.length && (f2 = n2.length), g2 = n2.window;
        } else g2 = i2, p2 = a2 - n2.offset, f2 = n2.length;
        f2 > h2 && (f2 = h2), h2 -= f2, n2.length -= f2;
        do {
          i2[a2++] = g2[p2++];
        } while (--f2);
        0 === n2.length && (n2.mode = 21);
        break;
      case 26:
        if (0 === h2) break t;
        i2[a2++] = n2.length, h2--, n2.mode = 21;
        break;
      case 27:
        if (n2.wrap) {
          for (; u2 < 32; ) {
            if (0 === s2) break t;
            s2--, l2 |= r2[o2++] << u2, u2 += 8;
          }
          if (d2 -= h2, t2.total_out += d2, n2.total += d2, d2 && (t2.adler = n2.check = n2.flags ? ii(n2.check, i2, d2, a2 - d2) : ei(n2.check, i2, d2, a2 - d2)), d2 = h2, (n2.flags ? l2 : Gi(l2)) !== n2.check) {
            t2.msg = "incorrect data check", n2.mode = 30;
            break;
          }
          l2 = 0, u2 = 0;
        }
        n2.mode = 28;
      case 28:
        if (n2.wrap && n2.flags) {
          for (; u2 < 32; ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          if (l2 !== (4294967295 & n2.total)) {
            t2.msg = "incorrect length check", n2.mode = 30;
            break;
          }
          l2 = 0, u2 = 0;
        }
        n2.mode = 29;
      case 29:
        S2 = 1;
        break t;
      case 30:
        S2 = -3;
        break t;
      case 31:
        return -4;
      case 32:
      default:
        return -2;
    }
    return t2.next_out = a2, t2.avail_out = h2, t2.next_in = o2, t2.avail_in = s2, n2.hold = l2, n2.bits = u2, (n2.wsize || d2 !== t2.avail_out && n2.mode < 30 && (n2.mode < 27 || 4 !== e2)) && eo(t2, t2.output, t2.next_out, d2 - t2.avail_out), c2 -= t2.avail_in, d2 -= t2.avail_out, t2.total_in += c2, t2.total_out += d2, n2.total += d2, n2.wrap && d2 && (t2.adler = n2.check = n2.flags ? ii(n2.check, i2, d2, t2.next_out - d2) : ei(n2.check, i2, d2, t2.next_out - d2)), t2.data_type = n2.bits + (n2.last ? 64 : 0) + (12 === n2.mode ? 128 : 0) + (20 === n2.mode || 15 === n2.mode ? 256 : 0), (0 === c2 && 0 === d2 || 4 === e2) && 0 === S2 && (S2 = -5), S2;
  }, inflateEnd: function(t2) {
    if (!t2 || !t2.state) return -2;
    var e2 = t2.state;
    return e2.window && (e2.window = null), t2.state = null, 0;
  }, inflateGetHeader: function(t2, e2) {
    var n2;
    return t2 && t2.state ? 0 == (2 & (n2 = t2.state).wrap) ? -2 : (n2.head = e2, e2.done = false, 0) : -2;
  }, inflateSetDictionary: function(t2, e2) {
    var n2, r2 = e2.length;
    return t2 && t2.state ? 0 !== (n2 = t2.state).wrap && 11 !== n2.mode ? -2 : 11 === n2.mode && ei(1, e2, r2, 0) !== n2.check ? -3 : eo(t2, e2, r2, r2) ? (n2.mode = 31, -4) : (n2.havedict = 1, 0) : -2;
  }, inflateInfo: "pako inflate (from Nodeca project)" };
  var ro = { Z_NO_FLUSH: 0, Z_PARTIAL_FLUSH: 1, Z_SYNC_FLUSH: 2, Z_FULL_FLUSH: 3, Z_FINISH: 4, Z_BLOCK: 5, Z_TREES: 6, Z_OK: 0, Z_STREAM_END: 1, Z_NEED_DICT: 2, Z_ERRNO: -1, Z_STREAM_ERROR: -2, Z_DATA_ERROR: -3, Z_BUF_ERROR: -5, Z_NO_COMPRESSION: 0, Z_BEST_SPEED: 1, Z_BEST_COMPRESSION: 9, Z_DEFAULT_COMPRESSION: -1, Z_FILTERED: 1, Z_HUFFMAN_ONLY: 2, Z_RLE: 3, Z_FIXED: 4, Z_DEFAULT_STRATEGY: 0, Z_BINARY: 0, Z_TEXT: 1, Z_UNKNOWN: 2, Z_DEFLATED: 8 };
  var io = function() {
    this.text = 0, this.time = 0, this.xflags = 0, this.os = 0, this.extra = null, this.extra_len = 0, this.name = "", this.comment = "", this.hcrc = 0, this.done = false;
  };
  var oo = Object.prototype.toString;
  function ao(t2) {
    if (!(this instanceof ao)) return new ao(t2);
    this.options = xr.assign({ chunkSize: 16384, windowBits: 0, to: "" }, t2 || {});
    var e2 = this.options;
    e2.raw && e2.windowBits >= 0 && e2.windowBits < 16 && (e2.windowBits = -e2.windowBits, 0 === e2.windowBits && (e2.windowBits = -15)), !(e2.windowBits >= 0 && e2.windowBits < 16) || t2 && t2.windowBits || (e2.windowBits += 32), e2.windowBits > 15 && e2.windowBits < 48 && 0 == (15 & e2.windowBits) && (e2.windowBits |= 15), this.err = 0, this.msg = "", this.ended = false, this.chunks = [], this.strm = new Di(), this.strm.avail_out = 0;
    var n2 = no.inflateInit2(this.strm, e2.windowBits);
    if (n2 !== ro.Z_OK) throw new Error(oi[n2]);
    if (this.header = new io(), no.inflateGetHeader(this.strm, this.header), e2.dictionary && ("string" == typeof e2.dictionary ? e2.dictionary = Oi(e2.dictionary) : "[object ArrayBuffer]" === oo.call(e2.dictionary) && (e2.dictionary = new Uint8Array(e2.dictionary)), e2.raw && (n2 = no.inflateSetDictionary(this.strm, e2.dictionary)) !== ro.Z_OK)) throw new Error(oi[n2]);
  }
  function so(t2, e2) {
    var n2 = new ao(e2);
    if (n2.push(t2, true), n2.err) throw n2.msg || oi[n2.err];
    return n2.result;
  }
  ao.prototype.push = function(t2, e2) {
    var n2, r2, i2, o2, a2, s2 = this.strm, h2 = this.options.chunkSize, l2 = this.options.dictionary, u2 = false;
    if (this.ended) return false;
    r2 = e2 === ~~e2 ? e2 : true === e2 ? ro.Z_FINISH : ro.Z_NO_FLUSH, "string" == typeof t2 ? s2.input = Bi(t2) : "[object ArrayBuffer]" === oo.call(t2) ? s2.input = new Uint8Array(t2) : s2.input = t2, s2.next_in = 0, s2.avail_in = s2.input.length;
    do {
      if (0 === s2.avail_out && (s2.output = new xr.Buf8(h2), s2.next_out = 0, s2.avail_out = h2), (n2 = no.inflate(s2, ro.Z_NO_FLUSH)) === ro.Z_NEED_DICT && l2 && (n2 = no.inflateSetDictionary(this.strm, l2)), n2 === ro.Z_BUF_ERROR && true === u2 && (n2 = ro.Z_OK, u2 = false), n2 !== ro.Z_STREAM_END && n2 !== ro.Z_OK) return this.onEnd(n2), this.ended = true, false;
      s2.next_out && (0 !== s2.avail_out && n2 !== ro.Z_STREAM_END && (0 !== s2.avail_in || r2 !== ro.Z_FINISH && r2 !== ro.Z_SYNC_FLUSH) || ("string" === this.options.to ? (i2 = Pi(s2.output, s2.next_out), o2 = s2.next_out - i2, a2 = Ni(s2.output, i2), s2.next_out = o2, s2.avail_out = h2 - o2, o2 && xr.arraySet(s2.output, s2.output, i2, o2, 0), this.onData(a2)) : this.onData(xr.shrinkBuf(s2.output, s2.next_out)))), 0 === s2.avail_in && 0 === s2.avail_out && (u2 = true);
    } while ((s2.avail_in > 0 || 0 === s2.avail_out) && n2 !== ro.Z_STREAM_END);
    return n2 === ro.Z_STREAM_END && (r2 = ro.Z_FINISH), r2 === ro.Z_FINISH ? (n2 = no.inflateEnd(this.strm), this.onEnd(n2), this.ended = true, n2 === ro.Z_OK) : r2 !== ro.Z_SYNC_FLUSH || (this.onEnd(ro.Z_OK), s2.avail_out = 0, true);
  }, ao.prototype.onData = function(t2) {
    this.chunks.push(t2);
  }, ao.prototype.onEnd = function(t2) {
    t2 === ro.Z_OK && ("string" === this.options.to ? this.result = this.chunks.join("") : this.result = xr.flattenChunks(this.chunks)), this.chunks = [], this.err = t2, this.msg = this.strm.msg;
  };
  var ho = { Inflate: ao, inflate: so, inflateRaw: function(t2, e2) {
    return (e2 = e2 || {}).raw = true, so(t2, e2);
  }, ungzip: so };
  var lo = {};
  (0, xr.assign)(lo, Mi, ho, ro);
  var uo = lo;
  var co = (function() {
    function t2(t3, e2) {
      this.major = String(t3), this.minor = String(e2);
    }
    return t2.prototype.toString = function() {
      var t3 = m(129);
      return "%PDF-" + this.major + "." + this.minor + "\n%" + t3 + t3 + t3 + t3;
    }, t2.prototype.sizeInBytes = function() {
      return 12 + this.major.length + this.minor.length;
    }, t2.prototype.copyBytesInto = function(t3, e2) {
      var n2 = e2;
      return t3[e2++] = wr.Percent, t3[e2++] = wr.P, t3[e2++] = wr.D, t3[e2++] = wr.F, t3[e2++] = wr.Dash, e2 += x(this.major, t3, e2), t3[e2++] = wr.Period, e2 += x(this.minor, t3, e2), t3[e2++] = wr.Newline, t3[e2++] = wr.Percent, t3[e2++] = 129, t3[e2++] = 129, t3[e2++] = 129, t3[e2++] = 129, e2 - n2;
    }, t2.forVersion = function(e2, n2) {
      return new t2(e2, n2);
    }, t2;
  })();
  var fo = (function() {
    function t2() {
    }
    return t2.prototype.clone = function(t3) {
      throw new Hn(this.constructor.name, "clone");
    }, t2.prototype.toString = function() {
      throw new Hn(this.constructor.name, "toString");
    }, t2.prototype.sizeInBytes = function() {
      throw new Hn(this.constructor.name, "sizeInBytes");
    }, t2.prototype.copyBytesInto = function(t3, e2) {
      throw new Hn(this.constructor.name, "copyBytesInto");
    }, t2;
  })();
  var po = (function(t2) {
    function n2(e2) {
      var n3 = t2.call(this) || this;
      return n3.numberValue = e2, n3.stringValue = ct(e2), n3;
    }
    return e(n2, t2), n2.prototype.asNumber = function() {
      return this.numberValue;
    }, n2.prototype.value = function() {
      return this.numberValue;
    }, n2.prototype.clone = function() {
      return n2.of(this.numberValue);
    }, n2.prototype.toString = function() {
      return this.stringValue;
    }, n2.prototype.sizeInBytes = function() {
      return this.stringValue.length;
    }, n2.prototype.copyBytesInto = function(t3, e2) {
      return e2 += x(this.stringValue, t3, e2), this.stringValue.length;
    }, n2.of = function(t3) {
      return new n2(t3);
    }, n2;
  })(fo);
  var go = (function(t2) {
    function n2(e2) {
      var n3 = t2.call(this) || this;
      return n3.array = [], n3.context = e2, n3;
    }
    return e(n2, t2), n2.prototype.size = function() {
      return this.array.length;
    }, n2.prototype.push = function(t3) {
      this.array.push(t3);
    }, n2.prototype.insert = function(t3, e2) {
      this.array.splice(t3, 0, e2);
    }, n2.prototype.indexOf = function(t3) {
      var e2 = this.array.indexOf(t3);
      return -1 === e2 ? void 0 : e2;
    }, n2.prototype.remove = function(t3) {
      this.array.splice(t3, 1);
    }, n2.prototype.set = function(t3, e2) {
      this.array[t3] = e2;
    }, n2.prototype.get = function(t3) {
      return this.array[t3];
    }, n2.prototype.lookupMaybe = function(t3) {
      for (var e2, n3 = [], r2 = 1; r2 < arguments.length; r2++) n3[r2 - 1] = arguments[r2];
      return (e2 = this.context).lookupMaybe.apply(e2, o([this.get(t3)], n3));
    }, n2.prototype.lookup = function(t3) {
      for (var e2, n3 = [], r2 = 1; r2 < arguments.length; r2++) n3[r2 - 1] = arguments[r2];
      return (e2 = this.context).lookup.apply(e2, o([this.get(t3)], n3));
    }, n2.prototype.asRectangle = function() {
      if (4 !== this.size()) throw new er(this.size());
      var t3 = this.lookup(0, po).asNumber(), e2 = this.lookup(1, po).asNumber();
      return { x: t3, y: e2, width: this.lookup(2, po).asNumber() - t3, height: this.lookup(3, po).asNumber() - e2 };
    }, n2.prototype.asArray = function() {
      return this.array.slice();
    }, n2.prototype.clone = function(t3) {
      for (var e2 = n2.withContext(t3 || this.context), r2 = 0, i2 = this.size(); r2 < i2; r2++) e2.push(this.array[r2]);
      return e2;
    }, n2.prototype.toString = function() {
      for (var t3 = "[ ", e2 = 0, n3 = this.size(); e2 < n3; e2++) t3 += this.get(e2).toString(), t3 += " ";
      return t3 += "]";
    }, n2.prototype.sizeInBytes = function() {
      for (var t3 = 3, e2 = 0, n3 = this.size(); e2 < n3; e2++) t3 += this.get(e2).sizeInBytes() + 1;
      return t3;
    }, n2.prototype.copyBytesInto = function(t3, e2) {
      var n3 = e2;
      t3[e2++] = wr.LeftSquareBracket, t3[e2++] = wr.Space;
      for (var r2 = 0, i2 = this.size(); r2 < i2; r2++) e2 += this.get(r2).copyBytesInto(t3, e2), t3[e2++] = wr.Space;
      return t3[e2++] = wr.RightSquareBracket, e2 - n3;
    }, n2.prototype.scalePDFNumbers = function(t3, e2) {
      for (var n3 = 0, r2 = this.size(); n3 < r2; n3++) {
        var i2 = this.lookup(n3);
        if (i2 instanceof po) {
          var o2 = n3 % 2 == 0 ? t3 : e2;
          this.set(n3, po.of(i2.asNumber() * o2));
        }
      }
    }, n2.withContext = function(t3) {
      return new n2(t3);
    }, n2;
  })(fo);
  var vo = {};
  var yo = (function(t2) {
    function n2(e2, n3) {
      var r2 = this;
      if (e2 !== vo) throw new _n("PDFBool");
      return (r2 = t2.call(this) || this).value = n3, r2;
    }
    return e(n2, t2), n2.prototype.asBoolean = function() {
      return this.value;
    }, n2.prototype.clone = function() {
      return this;
    }, n2.prototype.toString = function() {
      return String(this.value);
    }, n2.prototype.sizeInBytes = function() {
      return this.value ? 4 : 5;
    }, n2.prototype.copyBytesInto = function(t3, e2) {
      return this.value ? (t3[e2++] = wr.t, t3[e2++] = wr.r, t3[e2++] = wr.u, t3[e2++] = wr.e, 4) : (t3[e2++] = wr.f, t3[e2++] = wr.a, t3[e2++] = wr.l, t3[e2++] = wr.s, t3[e2++] = wr.e, 5);
    }, n2.True = new n2(vo, true), n2.False = new n2(vo, false), n2;
  })(fo);
  var mo = new Uint8Array(256);
  mo[wr.LeftParen] = 1, mo[wr.RightParen] = 1, mo[wr.LessThan] = 1, mo[wr.GreaterThan] = 1, mo[wr.LeftSquareBracket] = 1, mo[wr.RightSquareBracket] = 1, mo[wr.LeftCurly] = 1, mo[wr.RightCurly] = 1, mo[wr.ForwardSlash] = 1, mo[wr.Percent] = 1;
  var bo = new Uint8Array(256);
  bo[wr.Null] = 1, bo[wr.Tab] = 1, bo[wr.Newline] = 1, bo[wr.FormFeed] = 1, bo[wr.CarriageReturn] = 1, bo[wr.Space] = 1;
  for (wo = new Uint8Array(256), xo = 0; xo < 256; xo++) wo[xo] = bo[xo] || mo[xo] ? 1 : 0;
  var wo;
  var xo;
  wo[wr.Hash] = 1;
  var ko;
  var So = {};
  var Fo = /* @__PURE__ */ new Map();
  var Co = (function(t2) {
    function n2(e2, n3) {
      var r2 = this;
      if (e2 !== So) throw new _n("PDFName");
      r2 = t2.call(this) || this;
      for (var i2, o2 = "/", a2 = 0, s2 = n3.length; a2 < s2; a2++) {
        var h2 = n3[a2], l2 = p(h2);
        o2 += (i2 = l2) >= wr.ExclamationPoint && i2 <= wr.Tilde && !wo[i2] ? h2 : "#" + y(l2);
      }
      return r2.encodedName = o2, r2;
    }
    return e(n2, t2), n2.prototype.asBytes = function() {
      for (var t3 = [], e2 = "", n3 = false, r2 = function(e3) {
        void 0 !== e3 && t3.push(e3), n3 = false;
      }, i2 = 1, o2 = this.encodedName.length; i2 < o2; i2++) {
        var a2 = this.encodedName[i2], s2 = p(a2), h2 = this.encodedName[i2 + 1];
        n3 ? s2 >= wr.Zero && s2 <= wr.Nine || s2 >= wr.a && s2 <= wr.f || s2 >= wr.A && s2 <= wr.F ? 2 !== (e2 += a2).length && (h2 >= "0" && h2 <= "9" || h2 >= "a" && h2 <= "f" || h2 >= "A" && h2 <= "F") || (r2(parseInt(e2, 16)), e2 = "") : r2(s2) : s2 === wr.Hash ? n3 = true : r2(s2);
      }
      return new Uint8Array(t3);
    }, n2.prototype.decodeText = function() {
      var t3 = this.asBytes();
      return String.fromCharCode.apply(String, Array.from(t3));
    }, n2.prototype.asString = function() {
      return this.encodedName;
    }, n2.prototype.value = function() {
      return this.encodedName;
    }, n2.prototype.clone = function() {
      return this;
    }, n2.prototype.toString = function() {
      return this.encodedName;
    }, n2.prototype.sizeInBytes = function() {
      return this.encodedName.length;
    }, n2.prototype.copyBytesInto = function(t3, e2) {
      return e2 += x(this.encodedName, t3, e2), this.encodedName.length;
    }, n2.of = function(t3) {
      var e2 = (function(t4) {
        return t4.replace(/#([\dABCDEF]{2})/g, (function(t5, e3) {
          return b(e3);
        }));
      })(t3), r2 = Fo.get(e2);
      return r2 || (r2 = new n2(So, e2), Fo.set(e2, r2)), r2;
    }, n2.Length = n2.of("Length"), n2.FlateDecode = n2.of("FlateDecode"), n2.Resources = n2.of("Resources"), n2.Font = n2.of("Font"), n2.XObject = n2.of("XObject"), n2.ExtGState = n2.of("ExtGState"), n2.Contents = n2.of("Contents"), n2.Type = n2.of("Type"), n2.Parent = n2.of("Parent"), n2.MediaBox = n2.of("MediaBox"), n2.Page = n2.of("Page"), n2.Annots = n2.of("Annots"), n2.TrimBox = n2.of("TrimBox"), n2.ArtBox = n2.of("ArtBox"), n2.BleedBox = n2.of("BleedBox"), n2.CropBox = n2.of("CropBox"), n2.Rotate = n2.of("Rotate"), n2.Title = n2.of("Title"), n2.Author = n2.of("Author"), n2.Subject = n2.of("Subject"), n2.Creator = n2.of("Creator"), n2.Keywords = n2.of("Keywords"), n2.Producer = n2.of("Producer"), n2.CreationDate = n2.of("CreationDate"), n2.ModDate = n2.of("ModDate"), n2;
  })(fo);
  var Ao = new ((function(t2) {
    function n2() {
      return null !== t2 && t2.apply(this, arguments) || this;
    }
    return e(n2, t2), n2.prototype.asNull = function() {
      return null;
    }, n2.prototype.clone = function() {
      return this;
    }, n2.prototype.toString = function() {
      return "null";
    }, n2.prototype.sizeInBytes = function() {
      return 4;
    }, n2.prototype.copyBytesInto = function(t3, e2) {
      return t3[e2++] = wr.n, t3[e2++] = wr.u, t3[e2++] = wr.l, t3[e2++] = wr.l, 4;
    }, n2;
  })(fo))();
  var zo = (function(t2) {
    function n2(e2, n3) {
      var r2 = t2.call(this) || this;
      return r2.dict = e2, r2.context = n3, r2;
    }
    return e(n2, t2), n2.prototype.keys = function() {
      return Array.from(this.dict.keys());
    }, n2.prototype.values = function() {
      return Array.from(this.dict.values());
    }, n2.prototype.entries = function() {
      return Array.from(this.dict.entries());
    }, n2.prototype.set = function(t3, e2) {
      this.dict.set(t3, e2);
    }, n2.prototype.get = function(t3, e2) {
      void 0 === e2 && (e2 = false);
      var n3 = this.dict.get(t3);
      if (n3 !== Ao || e2) return n3;
    }, n2.prototype.has = function(t3) {
      var e2 = this.dict.get(t3);
      return void 0 !== e2 && e2 !== Ao;
    }, n2.prototype.lookupMaybe = function(t3) {
      for (var e2, n3 = [], r2 = 1; r2 < arguments.length; r2++) n3[r2 - 1] = arguments[r2];
      var i2 = n3.includes(Ao), a2 = (e2 = this.context).lookupMaybe.apply(e2, o([this.get(t3, i2)], n3));
      if (a2 !== Ao || i2) return a2;
    }, n2.prototype.lookup = function(t3) {
      for (var e2, n3 = [], r2 = 1; r2 < arguments.length; r2++) n3[r2 - 1] = arguments[r2];
      var i2 = n3.includes(Ao), a2 = (e2 = this.context).lookup.apply(e2, o([this.get(t3, i2)], n3));
      if (a2 !== Ao || i2) return a2;
    }, n2.prototype.delete = function(t3) {
      return this.dict.delete(t3);
    }, n2.prototype.asMap = function() {
      return new Map(this.dict);
    }, n2.prototype.uniqueKey = function(t3) {
      void 0 === t3 && (t3 = "");
      for (var e2 = this.keys(), n3 = Co.of(this.context.addRandomSuffix(t3, 10)); e2.includes(n3); ) n3 = Co.of(this.context.addRandomSuffix(t3, 10));
      return n3;
    }, n2.prototype.clone = function(t3) {
      for (var e2 = n2.withContext(t3 || this.context), r2 = this.entries(), i2 = 0, o2 = r2.length; i2 < o2; i2++) {
        var a2 = r2[i2], s2 = a2[0], h2 = a2[1];
        e2.set(s2, h2);
      }
      return e2;
    }, n2.prototype.toString = function() {
      for (var t3 = "<<\n", e2 = this.entries(), n3 = 0, r2 = e2.length; n3 < r2; n3++) {
        var i2 = e2[n3], o2 = i2[0], a2 = i2[1];
        t3 += o2.toString() + " " + a2.toString() + "\n";
      }
      return t3 += ">>";
    }, n2.prototype.sizeInBytes = function() {
      for (var t3 = 5, e2 = this.entries(), n3 = 0, r2 = e2.length; n3 < r2; n3++) {
        var i2 = e2[n3], o2 = i2[0], a2 = i2[1];
        t3 += o2.sizeInBytes() + a2.sizeInBytes() + 2;
      }
      return t3;
    }, n2.prototype.copyBytesInto = function(t3, e2) {
      var n3 = e2;
      t3[e2++] = wr.LessThan, t3[e2++] = wr.LessThan, t3[e2++] = wr.Newline;
      for (var r2 = this.entries(), i2 = 0, o2 = r2.length; i2 < o2; i2++) {
        var a2 = r2[i2], s2 = a2[0], h2 = a2[1];
        e2 += s2.copyBytesInto(t3, e2), t3[e2++] = wr.Space, e2 += h2.copyBytesInto(t3, e2), t3[e2++] = wr.Newline;
      }
      return t3[e2++] = wr.GreaterThan, t3[e2++] = wr.GreaterThan, e2 - n3;
    }, n2.withContext = function(t3) {
      return new n2(/* @__PURE__ */ new Map(), t3);
    }, n2.fromMapWithContext = function(t3, e2) {
      return new n2(t3, e2);
    }, n2;
  })(fo);
  var To = (function(t2) {
    function n2(e2) {
      var n3 = t2.call(this) || this;
      return n3.dict = e2, n3;
    }
    return e(n2, t2), n2.prototype.clone = function(t3) {
      throw new Hn(this.constructor.name, "clone");
    }, n2.prototype.getContentsString = function() {
      throw new Hn(this.constructor.name, "getContentsString");
    }, n2.prototype.getContents = function() {
      throw new Hn(this.constructor.name, "getContents");
    }, n2.prototype.getContentsSize = function() {
      throw new Hn(this.constructor.name, "getContentsSize");
    }, n2.prototype.updateDict = function() {
      var t3 = this.getContentsSize();
      this.dict.set(Co.Length, po.of(t3));
    }, n2.prototype.sizeInBytes = function() {
      return this.updateDict(), this.dict.sizeInBytes() + this.getContentsSize() + 18;
    }, n2.prototype.toString = function() {
      this.updateDict();
      var t3 = this.dict.toString();
      return t3 += "\nstream\n", t3 += this.getContentsString(), t3 += "\nendstream";
    }, n2.prototype.copyBytesInto = function(t3, e2) {
      this.updateDict();
      var n3 = e2;
      e2 += this.dict.copyBytesInto(t3, e2), t3[e2++] = wr.Newline, t3[e2++] = wr.s, t3[e2++] = wr.t, t3[e2++] = wr.r, t3[e2++] = wr.e, t3[e2++] = wr.a, t3[e2++] = wr.m, t3[e2++] = wr.Newline;
      for (var r2 = this.getContents(), i2 = 0, o2 = r2.length; i2 < o2; i2++) t3[e2++] = r2[i2];
      return t3[e2++] = wr.Newline, t3[e2++] = wr.e, t3[e2++] = wr.n, t3[e2++] = wr.d, t3[e2++] = wr.s, t3[e2++] = wr.t, t3[e2++] = wr.r, t3[e2++] = wr.e, t3[e2++] = wr.a, t3[e2++] = wr.m, e2 - n3;
    }, n2;
  })(fo);
  var Oo = (function(t2) {
    function n2(e2, n3) {
      var r2 = t2.call(this, e2) || this;
      return r2.contents = n3, r2;
    }
    return e(n2, t2), n2.prototype.asUint8Array = function() {
      return this.contents.slice();
    }, n2.prototype.clone = function(t3) {
      return n2.of(this.dict.clone(t3), this.contents.slice());
    }, n2.prototype.getContentsString = function() {
      return V(this.contents);
    }, n2.prototype.getContents = function() {
      return this.contents;
    }, n2.prototype.getContentsSize = function() {
      return this.contents.length;
    }, n2.of = function(t3, e2) {
      return new n2(t3, e2);
    }, n2;
  })(To);
  var Ro = {};
  var Bo = /* @__PURE__ */ new Map();
  var No = (function(t2) {
    function n2(e2, n3, r2) {
      var i2 = this;
      if (e2 !== Ro) throw new _n("PDFRef");
      return (i2 = t2.call(this) || this).objectNumber = n3, i2.generationNumber = r2, i2.tag = n3 + " " + r2 + " R", i2;
    }
    return e(n2, t2), n2.prototype.clone = function() {
      return this;
    }, n2.prototype.toString = function() {
      return this.tag;
    }, n2.prototype.sizeInBytes = function() {
      return this.tag.length;
    }, n2.prototype.copyBytesInto = function(t3, e2) {
      return e2 += x(this.tag, t3, e2), this.tag.length;
    }, n2.of = function(t3, e2) {
      void 0 === e2 && (e2 = 0);
      var r2 = t3 + " " + e2 + " R", i2 = Bo.get(r2);
      return i2 || (i2 = new n2(Ro, t3, e2), Bo.set(r2, i2)), i2;
    }, n2;
  })(fo);
  var Po = (function() {
    function t2(t3, e2) {
      this.name = t3, this.args = e2 || [];
    }
    return t2.prototype.clone = function(e2) {
      for (var n2 = new Array(this.args.length), r2 = 0, i2 = n2.length; r2 < i2; r2++) {
        var o2 = this.args[r2];
        n2[r2] = o2 instanceof fo ? o2.clone(e2) : o2;
      }
      return t2.of(this.name, n2);
    }, t2.prototype.toString = function() {
      for (var t3 = "", e2 = 0, n2 = this.args.length; e2 < n2; e2++) t3 += String(this.args[e2]) + " ";
      return t3 += this.name;
    }, t2.prototype.sizeInBytes = function() {
      for (var t3 = 0, e2 = 0, n2 = this.args.length; e2 < n2; e2++) {
        var r2 = this.args[e2];
        t3 += (r2 instanceof fo ? r2.sizeInBytes() : r2.length) + 1;
      }
      return t3 += this.name.length;
    }, t2.prototype.copyBytesInto = function(t3, e2) {
      for (var n2 = e2, r2 = 0, i2 = this.args.length; r2 < i2; r2++) {
        var o2 = this.args[r2];
        e2 += o2 instanceof fo ? o2.copyBytesInto(t3, e2) : x(o2, t3, e2), t3[e2++] = wr.Space;
      }
      return (e2 += x(this.name, t3, e2)) - n2;
    }, t2.of = function(e2, n2) {
      return new t2(e2, n2);
    }, t2;
  })();
  !(function(t2) {
    t2.NonStrokingColor = "sc", t2.NonStrokingColorN = "scn", t2.NonStrokingColorRgb = "rg", t2.NonStrokingColorGray = "g", t2.NonStrokingColorCmyk = "k", t2.NonStrokingColorspace = "cs", t2.StrokingColor = "SC", t2.StrokingColorN = "SCN", t2.StrokingColorRgb = "RG", t2.StrokingColorGray = "G", t2.StrokingColorCmyk = "K", t2.StrokingColorspace = "CS", t2.BeginMarkedContentSequence = "BDC", t2.BeginMarkedContent = "BMC", t2.EndMarkedContent = "EMC", t2.MarkedContentPointWithProps = "DP", t2.MarkedContentPoint = "MP", t2.DrawObject = "Do", t2.ConcatTransformationMatrix = "cm", t2.PopGraphicsState = "Q", t2.PushGraphicsState = "q", t2.SetFlatness = "i", t2.SetGraphicsStateParams = "gs", t2.SetLineCapStyle = "J", t2.SetLineDashPattern = "d", t2.SetLineJoinStyle = "j", t2.SetLineMiterLimit = "M", t2.SetLineWidth = "w", t2.SetTextMatrix = "Tm", t2.SetRenderingIntent = "ri", t2.AppendRectangle = "re", t2.BeginInlineImage = "BI", t2.BeginInlineImageData = "ID", t2.EndInlineImage = "EI", t2.ClipEvenOdd = "W*", t2.ClipNonZero = "W", t2.CloseAndStroke = "s", t2.CloseFillEvenOddAndStroke = "b*", t2.CloseFillNonZeroAndStroke = "b", t2.ClosePath = "h", t2.AppendBezierCurve = "c", t2.CurveToReplicateFinalPoint = "y", t2.CurveToReplicateInitialPoint = "v", t2.EndPath = "n", t2.FillEvenOddAndStroke = "B*", t2.FillEvenOdd = "f*", t2.FillNonZeroAndStroke = "B", t2.FillNonZero = "f", t2.LegacyFillNonZero = "F", t2.LineTo = "l", t2.MoveTo = "m", t2.ShadingFill = "sh", t2.StrokePath = "S", t2.BeginText = "BT", t2.EndText = "ET", t2.MoveText = "Td", t2.MoveTextSetLeading = "TD", t2.NextLine = "T*", t2.SetCharacterSpacing = "Tc", t2.SetFontAndSize = "Tf", t2.SetTextHorizontalScaling = "Tz", t2.SetTextLineHeight = "TL", t2.SetTextRenderingMode = "Tr", t2.SetTextRise = "Ts", t2.SetWordSpacing = "Tw", t2.ShowText = "Tj", t2.ShowTextAdjusted = "TJ", t2.ShowTextLine = "'", t2.ShowTextLineAndSpace = '"', t2.Type3D0 = "d0", t2.Type3D1 = "d1", t2.BeginCompatibilitySection = "BX", t2.EndCompatibilitySection = "EX";
  })(ko || (ko = {}));
  var Do;
  var jo = ko;
  var Eo = (function(t2) {
    function n2(e2, n3) {
      var r2 = t2.call(this, e2) || this;
      return r2.computeContents = function() {
        var t3 = r2.getUnencodedContents();
        return r2.encode ? uo.deflate(t3) : t3;
      }, r2.encode = n3, n3 && e2.set(Co.of("Filter"), Co.of("FlateDecode")), r2.contentsCache = Gn.populatedBy(r2.computeContents), r2;
    }
    return e(n2, t2), n2.prototype.getContents = function() {
      return this.contentsCache.access();
    }, n2.prototype.getContentsSize = function() {
      return this.contentsCache.access().length;
    }, n2.prototype.getUnencodedContents = function() {
      throw new Hn(this.constructor.name, "getUnencodedContents");
    }, n2;
  })(To);
  var Io = (function(t2) {
    function n2(e2, n3, r2) {
      void 0 === r2 && (r2 = true);
      var i2 = t2.call(this, e2, r2) || this;
      return i2.operators = n3, i2;
    }
    return e(n2, t2), n2.prototype.push = function() {
      for (var t3, e2 = [], n3 = 0; n3 < arguments.length; n3++) e2[n3] = arguments[n3];
      (t3 = this.operators).push.apply(t3, e2);
    }, n2.prototype.clone = function(t3) {
      for (var e2 = new Array(this.operators.length), r2 = 0, i2 = this.operators.length; r2 < i2; r2++) e2[r2] = this.operators[r2].clone(t3);
      var o2 = this.dict, a2 = this.encode;
      return n2.of(o2.clone(t3), e2, a2);
    }, n2.prototype.getContentsString = function() {
      for (var t3 = "", e2 = 0, n3 = this.operators.length; e2 < n3; e2++) t3 += this.operators[e2] + "\n";
      return t3;
    }, n2.prototype.getUnencodedContents = function() {
      for (var t3 = new Uint8Array(this.getUnencodedContentsSize()), e2 = 0, n3 = 0, r2 = this.operators.length; n3 < r2; n3++) e2 += this.operators[n3].copyBytesInto(t3, e2), t3[e2++] = wr.Newline;
      return t3;
    }, n2.prototype.getUnencodedContentsSize = function() {
      for (var t3 = 0, e2 = 0, n3 = this.operators.length; e2 < n3; e2++) t3 += this.operators[e2].sizeInBytes() + 1;
      return t3;
    }, n2.of = function(t3, e2, r2) {
      return void 0 === r2 && (r2 = true), new n2(t3, e2, r2);
    }, n2;
  })(Eo);
  var Mo = (function() {
    function t2(t3) {
      this.seed = t3;
    }
    return t2.prototype.nextInt = function() {
      var t3 = 1e4 * Math.sin(this.seed++);
      return t3 - Math.floor(t3);
    }, t2.withSeed = function(e2) {
      return new t2(e2);
    }, t2;
  })();
  var Uo = function(t2, e2) {
    var n2 = t2[0], r2 = e2[0];
    return n2.objectNumber - r2.objectNumber;
  };
  var Vo = (function() {
    function t2() {
      this.largestObjectNumber = 0, this.header = co.forVersion(1, 7), this.trailerInfo = {}, this.indirectObjects = /* @__PURE__ */ new Map(), this.rng = Mo.withSeed(1);
    }
    return t2.prototype.assign = function(t3, e2) {
      this.indirectObjects.set(t3, e2), t3.objectNumber > this.largestObjectNumber && (this.largestObjectNumber = t3.objectNumber);
    }, t2.prototype.nextRef = function() {
      return this.largestObjectNumber += 1, No.of(this.largestObjectNumber);
    }, t2.prototype.register = function(t3) {
      var e2 = this.nextRef();
      return this.assign(e2, t3), e2;
    }, t2.prototype.delete = function(t3) {
      return this.indirectObjects.delete(t3);
    }, t2.prototype.lookupMaybe = function(t3) {
      for (var e2 = [], n2 = 1; n2 < arguments.length; n2++) e2[n2 - 1] = arguments[n2];
      var r2 = e2.includes(Ao), i2 = t3 instanceof No ? this.indirectObjects.get(t3) : t3;
      if (i2 && (i2 !== Ao || r2)) {
        for (var o2 = 0, a2 = e2.length; o2 < a2; o2++) {
          var s2 = e2[o2];
          if (s2 === Ao) {
            if (i2 === Ao) return i2;
          } else if (i2 instanceof s2) return i2;
        }
        throw new Xn(e2, i2);
      }
    }, t2.prototype.lookup = function(t3) {
      for (var e2 = [], n2 = 1; n2 < arguments.length; n2++) e2[n2 - 1] = arguments[n2];
      var r2 = t3 instanceof No ? this.indirectObjects.get(t3) : t3;
      if (0 === e2.length) return r2;
      for (var i2 = 0, o2 = e2.length; i2 < o2; i2++) {
        var a2 = e2[i2];
        if (a2 === Ao) {
          if (r2 === Ao) return r2;
        } else if (r2 instanceof a2) return r2;
      }
      throw new Xn(e2, r2);
    }, t2.prototype.getObjectRef = function(t3) {
      for (var e2 = Array.from(this.indirectObjects.entries()), n2 = 0, r2 = e2.length; n2 < r2; n2++) {
        var i2 = e2[n2], o2 = i2[0];
        if (i2[1] === t3) return o2;
      }
    }, t2.prototype.enumerateIndirectObjects = function() {
      return Array.from(this.indirectObjects.entries()).sort(Uo);
    }, t2.prototype.obj = function(t3) {
      if (t3 instanceof fo) return t3;
      if (null == t3) return Ao;
      if ("string" == typeof t3) return Co.of(t3);
      if ("number" == typeof t3) return po.of(t3);
      if ("boolean" == typeof t3) return t3 ? yo.True : yo.False;
      if (Array.isArray(t3)) {
        for (var e2 = go.withContext(this), n2 = 0, r2 = t3.length; n2 < r2; n2++) e2.push(this.obj(t3[n2]));
        return e2;
      }
      var i2 = zo.withContext(this), o2 = Object.keys(t3);
      for (n2 = 0, r2 = o2.length; n2 < r2; n2++) {
        var a2 = o2[n2], s2 = t3[a2];
        void 0 !== s2 && i2.set(Co.of(a2), this.obj(s2));
      }
      return i2;
    }, t2.prototype.stream = function(t3, e2) {
      return void 0 === e2 && (e2 = {}), Oo.of(this.obj(e2), I(t3));
    }, t2.prototype.flateStream = function(t3, e2) {
      return void 0 === e2 && (e2 = {}), this.stream(uo.deflate(I(t3)), n(n({}, e2), { Filter: "FlateDecode" }));
    }, t2.prototype.contentStream = function(t3, e2) {
      return void 0 === e2 && (e2 = {}), Io.of(this.obj(e2), t3);
    }, t2.prototype.formXObject = function(t3, e2) {
      return void 0 === e2 && (e2 = {}), this.contentStream(t3, n(n({ BBox: this.obj([0, 0, 0, 0]), Matrix: this.obj([1, 0, 0, 1, 0, 0]) }, e2), { Type: "XObject", Subtype: "Form" }));
    }, t2.prototype.getPushGraphicsStateContentStream = function() {
      if (this.pushGraphicsStateContentStreamRef) return this.pushGraphicsStateContentStreamRef;
      var t3 = this.obj({}), e2 = Po.of(jo.PushGraphicsState), n2 = Io.of(t3, [e2]);
      return this.pushGraphicsStateContentStreamRef = this.register(n2), this.pushGraphicsStateContentStreamRef;
    }, t2.prototype.getPopGraphicsStateContentStream = function() {
      if (this.popGraphicsStateContentStreamRef) return this.popGraphicsStateContentStreamRef;
      var t3 = this.obj({}), e2 = Po.of(jo.PopGraphicsState), n2 = Io.of(t3, [e2]);
      return this.popGraphicsStateContentStreamRef = this.register(n2), this.popGraphicsStateContentStreamRef;
    }, t2.prototype.addRandomSuffix = function(t3, e2) {
      return void 0 === e2 && (e2 = 4), t3 + "-" + Math.floor(this.rng.nextInt() * Math.pow(10, e2));
    }, t2.create = function() {
      return new t2();
    }, t2;
  })();
  var Wo = (function(t2) {
    function n2(e2, n3, r2) {
      void 0 === r2 && (r2 = true);
      var i2 = t2.call(this, e2, n3) || this;
      return i2.normalized = false, i2.autoNormalizeCTM = r2, i2;
    }
    return e(n2, t2), n2.prototype.clone = function(t3) {
      for (var e2 = n2.fromMapWithContext(/* @__PURE__ */ new Map(), t3 || this.context, this.autoNormalizeCTM), r2 = this.entries(), i2 = 0, o2 = r2.length; i2 < o2; i2++) {
        var a2 = r2[i2], s2 = a2[0], h2 = a2[1];
        e2.set(s2, h2);
      }
      return e2;
    }, n2.prototype.Parent = function() {
      return this.lookupMaybe(Co.Parent, zo);
    }, n2.prototype.Contents = function() {
      return this.lookup(Co.of("Contents"));
    }, n2.prototype.Annots = function() {
      return this.lookupMaybe(Co.Annots, go);
    }, n2.prototype.BleedBox = function() {
      return this.lookupMaybe(Co.BleedBox, go);
    }, n2.prototype.TrimBox = function() {
      return this.lookupMaybe(Co.TrimBox, go);
    }, n2.prototype.ArtBox = function() {
      return this.lookupMaybe(Co.ArtBox, go);
    }, n2.prototype.Resources = function() {
      var t3 = this.getInheritableAttribute(Co.Resources);
      return this.context.lookupMaybe(t3, zo);
    }, n2.prototype.MediaBox = function() {
      var t3 = this.getInheritableAttribute(Co.MediaBox);
      return this.context.lookup(t3, go);
    }, n2.prototype.CropBox = function() {
      var t3 = this.getInheritableAttribute(Co.CropBox);
      return this.context.lookupMaybe(t3, go);
    }, n2.prototype.Rotate = function() {
      var t3 = this.getInheritableAttribute(Co.Rotate);
      return this.context.lookupMaybe(t3, po);
    }, n2.prototype.getInheritableAttribute = function(t3) {
      var e2;
      return this.ascend((function(n3) {
        e2 || (e2 = n3.get(t3));
      })), e2;
    }, n2.prototype.setParent = function(t3) {
      this.set(Co.Parent, t3);
    }, n2.prototype.addContentStream = function(t3) {
      var e2 = this.normalizedEntries().Contents || this.context.obj([]);
      this.set(Co.Contents, e2), e2.push(t3);
    }, n2.prototype.wrapContentStreams = function(t3, e2) {
      var n3 = this.Contents();
      return n3 instanceof go && (n3.insert(0, t3), n3.push(e2), true);
    }, n2.prototype.addAnnot = function(t3) {
      this.normalizedEntries().Annots.push(t3);
    }, n2.prototype.removeAnnot = function(t3) {
      var e2 = this.normalizedEntries().Annots, n3 = e2.indexOf(t3);
      void 0 !== n3 && e2.remove(n3);
    }, n2.prototype.setFontDictionary = function(t3, e2) {
      this.normalizedEntries().Font.set(t3, e2);
    }, n2.prototype.newFontDictionaryKey = function(t3) {
      return this.normalizedEntries().Font.uniqueKey(t3);
    }, n2.prototype.newFontDictionary = function(t3, e2) {
      var n3 = this.newFontDictionaryKey(t3);
      return this.setFontDictionary(n3, e2), n3;
    }, n2.prototype.setXObject = function(t3, e2) {
      this.normalizedEntries().XObject.set(t3, e2);
    }, n2.prototype.newXObjectKey = function(t3) {
      return this.normalizedEntries().XObject.uniqueKey(t3);
    }, n2.prototype.newXObject = function(t3, e2) {
      var n3 = this.newXObjectKey(t3);
      return this.setXObject(n3, e2), n3;
    }, n2.prototype.setExtGState = function(t3, e2) {
      this.normalizedEntries().ExtGState.set(t3, e2);
    }, n2.prototype.newExtGStateKey = function(t3) {
      return this.normalizedEntries().ExtGState.uniqueKey(t3);
    }, n2.prototype.newExtGState = function(t3, e2) {
      var n3 = this.newExtGStateKey(t3);
      return this.setExtGState(n3, e2), n3;
    }, n2.prototype.ascend = function(t3) {
      t3(this);
      var e2 = this.Parent();
      e2 && e2.ascend(t3);
    }, n2.prototype.normalize = function() {
      if (!this.normalized) {
        var t3 = this.context, e2 = this.get(Co.Contents);
        this.context.lookup(e2) instanceof To && this.set(Co.Contents, t3.obj([e2])), this.autoNormalizeCTM && this.wrapContentStreams(this.context.getPushGraphicsStateContentStream(), this.context.getPopGraphicsStateContentStream());
        var n3 = this.getInheritableAttribute(Co.Resources), r2 = t3.lookupMaybe(n3, zo) || t3.obj({});
        this.set(Co.Resources, r2);
        var i2 = r2.lookupMaybe(Co.Font, zo) || t3.obj({});
        r2.set(Co.Font, i2);
        var o2 = r2.lookupMaybe(Co.XObject, zo) || t3.obj({});
        r2.set(Co.XObject, o2);
        var a2 = r2.lookupMaybe(Co.ExtGState, zo) || t3.obj({});
        r2.set(Co.ExtGState, a2);
        var s2 = this.Annots() || t3.obj([]);
        this.set(Co.Annots, s2), this.normalized = true;
      }
    }, n2.prototype.normalizedEntries = function() {
      this.normalize();
      var t3 = this.Annots(), e2 = this.Resources();
      return { Annots: t3, Resources: e2, Contents: this.Contents(), Font: e2.lookup(Co.Font, zo), XObject: e2.lookup(Co.XObject, zo), ExtGState: e2.lookup(Co.ExtGState, zo) };
    }, n2.InheritableEntries = ["Resources", "MediaBox", "CropBox", "Rotate"], n2.withContextAndParent = function(t3, e2) {
      var r2 = /* @__PURE__ */ new Map();
      return r2.set(Co.Type, Co.Page), r2.set(Co.Parent, e2), r2.set(Co.Resources, t3.obj({})), r2.set(Co.MediaBox, t3.obj([0, 0, 612, 792])), new n2(r2, t3, false);
    }, n2.fromMapWithContext = function(t3, e2, r2) {
      return void 0 === r2 && (r2 = true), new n2(t3, e2, r2);
    }, n2;
  })(zo);
  var qo = (function() {
    function t2(t3, e2) {
      var n2 = this;
      this.traversedObjects = /* @__PURE__ */ new Map(), this.copy = function(t4) {
        return t4 instanceof Wo ? n2.copyPDFPage(t4) : t4 instanceof zo ? n2.copyPDFDict(t4) : t4 instanceof go ? n2.copyPDFArray(t4) : t4 instanceof To ? n2.copyPDFStream(t4) : t4 instanceof No ? n2.copyPDFIndirectObject(t4) : t4.clone();
      }, this.copyPDFPage = function(t4) {
        for (var e3 = t4.clone(), r2 = Wo.InheritableEntries, i2 = 0, o2 = r2.length; i2 < o2; i2++) {
          var a2 = Co.of(r2[i2]), s2 = e3.getInheritableAttribute(a2);
          !e3.get(a2) && s2 && e3.set(a2, s2);
        }
        return e3.delete(Co.of("Parent")), n2.copyPDFDict(e3);
      }, this.copyPDFDict = function(t4) {
        if (n2.traversedObjects.has(t4)) return n2.traversedObjects.get(t4);
        var e3 = t4.clone(n2.dest);
        n2.traversedObjects.set(t4, e3);
        for (var r2 = t4.entries(), i2 = 0, o2 = r2.length; i2 < o2; i2++) {
          var a2 = r2[i2], s2 = a2[0], h2 = a2[1];
          e3.set(s2, n2.copy(h2));
        }
        return e3;
      }, this.copyPDFArray = function(t4) {
        if (n2.traversedObjects.has(t4)) return n2.traversedObjects.get(t4);
        var e3 = t4.clone(n2.dest);
        n2.traversedObjects.set(t4, e3);
        for (var r2 = 0, i2 = t4.size(); r2 < i2; r2++) {
          var o2 = t4.get(r2);
          e3.set(r2, n2.copy(o2));
        }
        return e3;
      }, this.copyPDFStream = function(t4) {
        if (n2.traversedObjects.has(t4)) return n2.traversedObjects.get(t4);
        var e3 = t4.clone(n2.dest);
        n2.traversedObjects.set(t4, e3);
        for (var r2 = t4.dict.entries(), i2 = 0, o2 = r2.length; i2 < o2; i2++) {
          var a2 = r2[i2], s2 = a2[0], h2 = a2[1];
          e3.dict.set(s2, n2.copy(h2));
        }
        return e3;
      }, this.copyPDFIndirectObject = function(t4) {
        if (!n2.traversedObjects.has(t4)) {
          var e3 = n2.dest.nextRef();
          n2.traversedObjects.set(t4, e3);
          var r2 = n2.src.lookup(t4);
          if (r2) {
            var i2 = n2.copy(r2);
            n2.dest.assign(e3, i2);
          }
        }
        return n2.traversedObjects.get(t4);
      }, this.src = t3, this.dest = e2;
    }
    return t2.for = function(e2, n2) {
      return new t2(e2, n2);
    }, t2;
  })();
  var Ko = (function() {
    function t2(t3) {
      this.subsections = t3 ? [[t3]] : [], this.chunkIdx = 0, this.chunkLength = t3 ? 1 : 0;
    }
    return t2.prototype.addEntry = function(t3, e2) {
      this.append({ ref: t3, offset: e2, deleted: false });
    }, t2.prototype.addDeletedEntry = function(t3, e2) {
      this.append({ ref: t3, offset: e2, deleted: true });
    }, t2.prototype.toString = function() {
      for (var t3 = "xref\n", e2 = 0, n2 = this.subsections.length; e2 < n2; e2++) {
        var r2 = this.subsections[e2];
        t3 += r2[0].ref.objectNumber + " " + r2.length + "\n";
        for (var i2 = 0, o2 = r2.length; i2 < o2; i2++) {
          var a2 = r2[i2];
          t3 += w(String(a2.offset), 10, "0"), t3 += " ", t3 += w(String(a2.ref.generationNumber), 5, "0"), t3 += " ", t3 += a2.deleted ? "f" : "n", t3 += " \n";
        }
      }
      return t3;
    }, t2.prototype.sizeInBytes = function() {
      for (var t3 = 5, e2 = 0, n2 = this.subsections.length; e2 < n2; e2++) {
        var r2 = this.subsections[e2], i2 = r2.length, o2 = r2[0];
        t3 += 2, t3 += String(o2.ref.objectNumber).length, t3 += String(i2).length, t3 += 20 * i2;
      }
      return t3;
    }, t2.prototype.copyBytesInto = function(t3, e2) {
      var n2 = e2;
      return t3[e2++] = wr.x, t3[e2++] = wr.r, t3[e2++] = wr.e, t3[e2++] = wr.f, t3[e2++] = wr.Newline, (e2 += this.copySubsectionsIntoBuffer(this.subsections, t3, e2)) - n2;
    }, t2.prototype.copySubsectionsIntoBuffer = function(t3, e2, n2) {
      for (var r2 = n2, i2 = t3.length, o2 = 0; o2 < i2; o2++) {
        var a2 = this.subsections[o2], s2 = String(a2[0].ref.objectNumber);
        n2 += x(s2, e2, n2), e2[n2++] = wr.Space;
        var h2 = String(a2.length);
        n2 += x(h2, e2, n2), e2[n2++] = wr.Newline, n2 += this.copyEntriesIntoBuffer(a2, e2, n2);
      }
      return n2 - r2;
    }, t2.prototype.copyEntriesIntoBuffer = function(t3, e2, n2) {
      for (var r2 = t3.length, i2 = 0; i2 < r2; i2++) {
        var o2 = t3[i2], a2 = w(String(o2.offset), 10, "0");
        n2 += x(a2, e2, n2), e2[n2++] = wr.Space;
        var s2 = w(String(o2.ref.generationNumber), 5, "0");
        n2 += x(s2, e2, n2), e2[n2++] = wr.Space, e2[n2++] = o2.deleted ? wr.f : wr.n, e2[n2++] = wr.Space, e2[n2++] = wr.Newline;
      }
      return 20 * r2;
    }, t2.prototype.append = function(t3) {
      if (0 === this.chunkLength) return this.subsections.push([t3]), this.chunkIdx = 0, void (this.chunkLength = 1);
      var e2 = this.subsections[this.chunkIdx], n2 = e2[this.chunkLength - 1];
      t3.ref.objectNumber - n2.ref.objectNumber > 1 ? (this.subsections.push([t3]), this.chunkIdx += 1, this.chunkLength = 1) : (e2.push(t3), this.chunkLength += 1);
    }, t2.create = function() {
      return new t2({ ref: No.of(0, 65535), offset: 0, deleted: true });
    }, t2.createEmpty = function() {
      return new t2();
    }, t2;
  })();
  var Lo = (function() {
    function t2(t3) {
      this.lastXRefOffset = String(t3);
    }
    return t2.prototype.toString = function() {
      return "startxref\n" + this.lastXRefOffset + "\n%%EOF";
    }, t2.prototype.sizeInBytes = function() {
      return 16 + this.lastXRefOffset.length;
    }, t2.prototype.copyBytesInto = function(t3, e2) {
      var n2 = e2;
      return t3[e2++] = wr.s, t3[e2++] = wr.t, t3[e2++] = wr.a, t3[e2++] = wr.r, t3[e2++] = wr.t, t3[e2++] = wr.x, t3[e2++] = wr.r, t3[e2++] = wr.e, t3[e2++] = wr.f, t3[e2++] = wr.Newline, e2 += x(this.lastXRefOffset, t3, e2), t3[e2++] = wr.Newline, t3[e2++] = wr.Percent, t3[e2++] = wr.Percent, t3[e2++] = wr.E, t3[e2++] = wr.O, t3[e2++] = wr.F, e2 - n2;
    }, t2.forLastCrossRefSectionOffset = function(e2) {
      return new t2(e2);
    }, t2;
  })();
  var Go = (function() {
    function t2(t3) {
      this.dict = t3;
    }
    return t2.prototype.toString = function() {
      return "trailer\n" + this.dict.toString();
    }, t2.prototype.sizeInBytes = function() {
      return 8 + this.dict.sizeInBytes();
    }, t2.prototype.copyBytesInto = function(t3, e2) {
      var n2 = e2;
      return t3[e2++] = wr.t, t3[e2++] = wr.r, t3[e2++] = wr.a, t3[e2++] = wr.i, t3[e2++] = wr.l, t3[e2++] = wr.e, t3[e2++] = wr.r, t3[e2++] = wr.Newline, (e2 += this.dict.copyBytesInto(t3, e2)) - n2;
    }, t2.of = function(e2) {
      return new t2(e2);
    }, t2;
  })();
  var Ho = (function(t2) {
    function n2(e2, n3, r2) {
      void 0 === r2 && (r2 = true);
      var i2 = t2.call(this, e2.obj({}), r2) || this;
      return i2.objects = n3, i2.offsets = i2.computeObjectOffsets(), i2.offsetsString = i2.computeOffsetsString(), i2.dict.set(Co.of("Type"), Co.of("ObjStm")), i2.dict.set(Co.of("N"), po.of(i2.objects.length)), i2.dict.set(Co.of("First"), po.of(i2.offsetsString.length)), i2;
    }
    return e(n2, t2), n2.prototype.getObjectsCount = function() {
      return this.objects.length;
    }, n2.prototype.clone = function(t3) {
      return n2.withContextAndObjects(t3 || this.dict.context, this.objects.slice(), this.encode);
    }, n2.prototype.getContentsString = function() {
      for (var t3 = this.offsetsString, e2 = 0, n3 = this.objects.length; e2 < n3; e2++) {
        t3 += this.objects[e2][1] + "\n";
      }
      return t3;
    }, n2.prototype.getUnencodedContents = function() {
      for (var t3 = new Uint8Array(this.getUnencodedContentsSize()), e2 = x(this.offsetsString, t3, 0), n3 = 0, r2 = this.objects.length; n3 < r2; n3++) {
        e2 += this.objects[n3][1].copyBytesInto(t3, e2), t3[e2++] = wr.Newline;
      }
      return t3;
    }, n2.prototype.getUnencodedContentsSize = function() {
      return this.offsetsString.length + E(this.offsets)[1] + E(this.objects)[1].sizeInBytes() + 1;
    }, n2.prototype.computeOffsetsString = function() {
      for (var t3 = "", e2 = 0, n3 = this.offsets.length; e2 < n3; e2++) {
        var r2 = this.offsets[e2];
        t3 += r2[0] + " " + r2[1] + " ";
      }
      return t3;
    }, n2.prototype.computeObjectOffsets = function() {
      for (var t3 = 0, e2 = new Array(this.objects.length), n3 = 0, r2 = this.objects.length; n3 < r2; n3++) {
        var i2 = this.objects[n3], o2 = i2[0], a2 = i2[1];
        e2[n3] = [o2.objectNumber, t3], t3 += a2.sizeInBytes() + 1;
      }
      return e2;
    }, n2.withContextAndObjects = function(t3, e2, r2) {
      return void 0 === r2 && (r2 = true), new n2(t3, e2, r2);
    }, n2;
  })(Eo);
  var _o = (function() {
    function t2(t3, e2) {
      var n2 = this;
      this.parsedObjects = 0, this.shouldWaitForTick = function(t4) {
        return n2.parsedObjects += t4, n2.parsedObjects % n2.objectsPerTick == 0;
      }, this.context = t3, this.objectsPerTick = e2;
    }
    return t2.prototype.serializeToBuffer = function() {
      return r(this, void 0, void 0, (function() {
        var t3, e2, n2, r2, o2, a2, s2, h2, l2, u2, c2, d2, f2, p2, g2, v2, y2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              return [4, this.computeBufferSize()];
            case 1:
              t3 = i2.sent(), e2 = t3.size, n2 = t3.header, r2 = t3.indirectObjects, o2 = t3.xref, a2 = t3.trailerDict, s2 = t3.trailer, h2 = 0, l2 = new Uint8Array(e2), h2 += n2.copyBytesInto(l2, h2), l2[h2++] = wr.Newline, l2[h2++] = wr.Newline, u2 = 0, c2 = r2.length, i2.label = 2;
            case 2:
              return u2 < c2 ? (d2 = r2[u2], f2 = d2[0], p2 = d2[1], g2 = String(f2.objectNumber), h2 += x(g2, l2, h2), l2[h2++] = wr.Space, v2 = String(f2.generationNumber), h2 += x(v2, l2, h2), l2[h2++] = wr.Space, l2[h2++] = wr.o, l2[h2++] = wr.b, l2[h2++] = wr.j, l2[h2++] = wr.Newline, h2 += p2.copyBytesInto(l2, h2), l2[h2++] = wr.Newline, l2[h2++] = wr.e, l2[h2++] = wr.n, l2[h2++] = wr.d, l2[h2++] = wr.o, l2[h2++] = wr.b, l2[h2++] = wr.j, l2[h2++] = wr.Newline, l2[h2++] = wr.Newline, y2 = p2 instanceof Ho ? p2.getObjectsCount() : 1, this.shouldWaitForTick(y2) ? [4, Z()] : [3, 4]) : [3, 5];
            case 3:
              i2.sent(), i2.label = 4;
            case 4:
              return u2++, [3, 2];
            case 5:
              return o2 && (h2 += o2.copyBytesInto(l2, h2), l2[h2++] = wr.Newline), a2 && (h2 += a2.copyBytesInto(l2, h2), l2[h2++] = wr.Newline, l2[h2++] = wr.Newline), h2 += s2.copyBytesInto(l2, h2), [2, l2];
          }
        }));
      }));
    }, t2.prototype.computeIndirectObjectSize = function(t3) {
      var e2 = t3[0], n2 = t3[1];
      return e2.sizeInBytes() + 3 + (n2.sizeInBytes() + 9);
    }, t2.prototype.createTrailerDict = function() {
      return this.context.obj({ Size: this.context.largestObjectNumber + 1, Root: this.context.trailerInfo.Root, Encrypt: this.context.trailerInfo.Encrypt, Info: this.context.trailerInfo.Info, ID: this.context.trailerInfo.ID });
    }, t2.prototype.computeBufferSize = function() {
      return r(this, void 0, void 0, (function() {
        var t3, e2, n2, r2, o2, a2, s2, h2, l2, u2, c2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              t3 = co.forVersion(1, 7), e2 = t3.sizeInBytes() + 2, n2 = Ko.create(), r2 = this.context.enumerateIndirectObjects(), o2 = 0, a2 = r2.length, i2.label = 1;
            case 1:
              return o2 < a2 ? (s2 = r2[o2], h2 = s2[0], n2.addEntry(h2, e2), e2 += this.computeIndirectObjectSize(s2), this.shouldWaitForTick(1) ? [4, Z()] : [3, 3]) : [3, 4];
            case 2:
              i2.sent(), i2.label = 3;
            case 3:
              return o2++, [3, 1];
            case 4:
              return l2 = e2, e2 += n2.sizeInBytes() + 1, u2 = Go.of(this.createTrailerDict()), e2 += u2.sizeInBytes() + 2, c2 = Lo.forLastCrossRefSectionOffset(l2), [2, { size: e2 += c2.sizeInBytes(), header: t3, indirectObjects: r2, xref: n2, trailerDict: u2, trailer: c2 }];
          }
        }));
      }));
    }, t2.forContext = function(e2, n2) {
      return new t2(e2, n2);
    }, t2;
  })();
  var Xo = (function(t2) {
    function n2(e2) {
      var n3 = t2.call(this) || this;
      return n3.data = e2, n3;
    }
    return e(n2, t2), n2.prototype.clone = function() {
      return n2.of(this.data.slice());
    }, n2.prototype.toString = function() {
      return "PDFInvalidObject(" + this.data.length + " bytes)";
    }, n2.prototype.sizeInBytes = function() {
      return this.data.length;
    }, n2.prototype.copyBytesInto = function(t3, e2) {
      for (var n3 = this.data.length, r2 = 0; r2 < n3; r2++) t3[e2++] = this.data[r2];
      return n3;
    }, n2.of = function(t3) {
      return new n2(t3);
    }, n2;
  })(fo);
  !(function(t2) {
    t2[t2.Deleted = 0] = "Deleted", t2[t2.Uncompressed = 1] = "Uncompressed", t2[t2.Compressed = 2] = "Compressed";
  })(Do || (Do = {}));
  var Zo;
  var Yo = (function(t2) {
    function n2(e2, n3, r2) {
      void 0 === r2 && (r2 = true);
      var i2 = t2.call(this, e2, r2) || this;
      return i2.computeIndex = function() {
        for (var t3 = [], e3 = 0, n4 = 0, r3 = i2.entries.length; n4 < r3; n4++) {
          var o2 = i2.entries[n4], a2 = i2.entries[n4 - 1];
          0 === n4 ? t3.push(o2.ref.objectNumber) : o2.ref.objectNumber - a2.ref.objectNumber > 1 && (t3.push(e3), t3.push(o2.ref.objectNumber), e3 = 0), e3 += 1;
        }
        return t3.push(e3), t3;
      }, i2.computeEntryTuples = function() {
        for (var t3 = new Array(i2.entries.length), e3 = 0, n4 = i2.entries.length; e3 < n4; e3++) {
          var r3 = i2.entries[e3];
          if (r3.type === Do.Deleted) {
            var o2 = r3.type, a2 = r3.nextFreeObjectNumber, s2 = r3.ref;
            t3[e3] = [o2, a2, s2.generationNumber];
          }
          if (r3.type === Do.Uncompressed) {
            o2 = r3.type;
            var h2 = r3.offset;
            s2 = r3.ref;
            t3[e3] = [o2, h2, s2.generationNumber];
          }
          if (r3.type === Do.Compressed) {
            o2 = r3.type;
            var l2 = r3.objectStreamRef, u2 = r3.index;
            t3[e3] = [o2, l2.objectNumber, u2];
          }
        }
        return t3;
      }, i2.computeMaxEntryByteWidths = function() {
        for (var t3 = i2.entryTuplesCache.access(), e3 = [0, 0, 0], n4 = 0, r3 = t3.length; n4 < r3; n4++) {
          var o2 = t3[n4], a2 = o2[0], s2 = o2[1], h2 = o2[2], l2 = dt(a2), u2 = dt(s2), c2 = dt(h2);
          l2 > e3[0] && (e3[0] = l2), u2 > e3[1] && (e3[1] = u2), c2 > e3[2] && (e3[2] = c2);
        }
        return e3;
      }, i2.entries = n3 || [], i2.entryTuplesCache = Gn.populatedBy(i2.computeEntryTuples), i2.maxByteWidthsCache = Gn.populatedBy(i2.computeMaxEntryByteWidths), i2.indexCache = Gn.populatedBy(i2.computeIndex), e2.set(Co.of("Type"), Co.of("XRef")), i2;
    }
    return e(n2, t2), n2.prototype.addDeletedEntry = function(t3, e2) {
      var n3 = Do.Deleted;
      this.entries.push({ type: n3, ref: t3, nextFreeObjectNumber: e2 }), this.entryTuplesCache.invalidate(), this.maxByteWidthsCache.invalidate(), this.indexCache.invalidate(), this.contentsCache.invalidate();
    }, n2.prototype.addUncompressedEntry = function(t3, e2) {
      var n3 = Do.Uncompressed;
      this.entries.push({ type: n3, ref: t3, offset: e2 }), this.entryTuplesCache.invalidate(), this.maxByteWidthsCache.invalidate(), this.indexCache.invalidate(), this.contentsCache.invalidate();
    }, n2.prototype.addCompressedEntry = function(t3, e2, n3) {
      var r2 = Do.Compressed;
      this.entries.push({ type: r2, ref: t3, objectStreamRef: e2, index: n3 }), this.entryTuplesCache.invalidate(), this.maxByteWidthsCache.invalidate(), this.indexCache.invalidate(), this.contentsCache.invalidate();
    }, n2.prototype.clone = function(t3) {
      var e2 = this.dict, r2 = this.entries, i2 = this.encode;
      return n2.of(e2.clone(t3), r2.slice(), i2);
    }, n2.prototype.getContentsString = function() {
      for (var t3 = this.entryTuplesCache.access(), e2 = this.maxByteWidthsCache.access(), n3 = "", r2 = 0, i2 = t3.length; r2 < i2; r2++) {
        for (var o2 = t3[r2], a2 = o2[0], s2 = o2[1], h2 = o2[2], l2 = K(ft(a2)), u2 = K(ft(s2)), c2 = K(ft(h2)), d2 = e2[0] - 1; d2 >= 0; d2--) n3 += (l2[d2] || 0).toString(2);
        for (d2 = e2[1] - 1; d2 >= 0; d2--) n3 += (u2[d2] || 0).toString(2);
        for (d2 = e2[2] - 1; d2 >= 0; d2--) n3 += (c2[d2] || 0).toString(2);
      }
      return n3;
    }, n2.prototype.getUnencodedContents = function() {
      for (var t3 = this.entryTuplesCache.access(), e2 = this.maxByteWidthsCache.access(), n3 = new Uint8Array(this.getUnencodedContentsSize()), r2 = 0, i2 = 0, o2 = t3.length; i2 < o2; i2++) {
        for (var a2 = t3[i2], s2 = a2[0], h2 = a2[1], l2 = a2[2], u2 = K(ft(s2)), c2 = K(ft(h2)), d2 = K(ft(l2)), f2 = e2[0] - 1; f2 >= 0; f2--) n3[r2++] = u2[f2] || 0;
        for (f2 = e2[1] - 1; f2 >= 0; f2--) n3[r2++] = c2[f2] || 0;
        for (f2 = e2[2] - 1; f2 >= 0; f2--) n3[r2++] = d2[f2] || 0;
      }
      return n3;
    }, n2.prototype.getUnencodedContentsSize = function() {
      var t3 = this.maxByteWidthsCache.access();
      return L(t3) * this.entries.length;
    }, n2.prototype.updateDict = function() {
      t2.prototype.updateDict.call(this);
      var e2 = this.maxByteWidthsCache.access(), n3 = this.indexCache.access(), r2 = this.dict.context;
      this.dict.set(Co.of("W"), r2.obj(e2)), this.dict.set(Co.of("Index"), r2.obj(n3));
    }, n2.create = function(t3, e2) {
      void 0 === e2 && (e2 = true);
      var r2 = new n2(t3, [], e2);
      return r2.addDeletedEntry(No.of(0, 65535), 0), r2;
    }, n2.of = function(t3, e2, r2) {
      return void 0 === r2 && (r2 = true), new n2(t3, e2, r2);
    }, n2;
  })(Eo);
  var Jo = (function(t2) {
    function n2(e2, n3, r2, i2) {
      var o2 = t2.call(this, e2, n3) || this;
      return o2.encodeStreams = r2, o2.objectsPerStream = i2, o2;
    }
    return e(n2, t2), n2.prototype.computeBufferSize = function() {
      return r(this, void 0, void 0, (function() {
        var t3, e2, n3, r2, o2, a2, s2, h2, l2, u2, c2, d2, f2, p2, g2, v2, y2, m2, b2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              t3 = this.context.largestObjectNumber + 1, e2 = co.forVersion(1, 7), n3 = e2.sizeInBytes() + 2, r2 = Yo.create(this.createTrailerDict(), this.encodeStreams), o2 = [], a2 = [], s2 = [], h2 = this.context.enumerateIndirectObjects(), d2 = 0, f2 = h2.length, i2.label = 1;
            case 1:
              return d2 < f2 ? (l2 = h2[d2], g2 = l2[0], u2 = l2[1], g2 === this.context.trailerInfo.Encrypt || u2 instanceof To || u2 instanceof Xo || 0 !== g2.generationNumber ? (o2.push(l2), r2.addUncompressedEntry(g2, n3), n3 += this.computeIndirectObjectSize(l2), this.shouldWaitForTick(1) ? [4, Z()] : [3, 3]) : [3, 4]) : [3, 6];
            case 2:
              i2.sent(), i2.label = 3;
            case 3:
              return [3, 5];
            case 4:
              p2 = E(a2), c2 = E(s2), p2 && p2.length % this.objectsPerStream != 0 || (p2 = [], a2.push(p2), c2 = No.of(t3++), s2.push(c2)), r2.addCompressedEntry(g2, c2, p2.length), p2.push(l2), i2.label = 5;
            case 5:
              return d2++, [3, 1];
            case 6:
              d2 = 0, f2 = a2.length, i2.label = 7;
            case 7:
              return d2 < f2 ? (p2 = a2[d2], g2 = s2[d2], v2 = Ho.withContextAndObjects(this.context, p2, this.encodeStreams), r2.addUncompressedEntry(g2, n3), n3 += this.computeIndirectObjectSize([g2, v2]), o2.push([g2, v2]), this.shouldWaitForTick(p2.length) ? [4, Z()] : [3, 9]) : [3, 10];
            case 8:
              i2.sent(), i2.label = 9;
            case 9:
              return d2++, [3, 7];
            case 10:
              return y2 = No.of(t3++), r2.dict.set(Co.of("Size"), po.of(t3)), r2.addUncompressedEntry(y2, n3), m2 = n3, n3 += this.computeIndirectObjectSize([y2, r2]), o2.push([y2, r2]), b2 = Lo.forLastCrossRefSectionOffset(m2), [2, { size: n3 += b2.sizeInBytes(), header: e2, indirectObjects: o2, trailer: b2 }];
          }
        }));
      }));
    }, n2.forContext = function(t3, e2, r2, i2) {
      return void 0 === r2 && (r2 = true), void 0 === i2 && (i2 = 50), new n2(t3, e2, r2, i2);
    }, n2;
  })(_o);
  var Qo = (function(t2) {
    function n2(e2) {
      var n3 = t2.call(this) || this;
      return n3.value = e2, n3;
    }
    return e(n2, t2), n2.prototype.asBytes = function() {
      for (var t3 = this.value + (this.value.length % 2 == 1 ? "0" : ""), e2 = t3.length, n3 = new Uint8Array(t3.length / 2), r2 = 0, i2 = 0; r2 < e2; ) {
        var o2 = parseInt(t3.substring(r2, r2 + 2), 16);
        n3[i2] = o2, r2 += 2, i2 += 1;
      }
      return n3;
    }, n2.prototype.decodeText = function() {
      var t3 = this.asBytes();
      return ut(t3) ? rt(t3) : Ln(t3);
    }, n2.prototype.decodeDate = function() {
      var t3 = this.decodeText(), e2 = D(t3);
      if (!e2) throw new nr(t3);
      return e2;
    }, n2.prototype.asString = function() {
      return this.value;
    }, n2.prototype.clone = function() {
      return n2.of(this.value);
    }, n2.prototype.toString = function() {
      return "<" + this.value + ">";
    }, n2.prototype.sizeInBytes = function() {
      return this.value.length + 2;
    }, n2.prototype.copyBytesInto = function(t3, e2) {
      return t3[e2++] = wr.LessThan, e2 += x(this.value, t3, e2), t3[e2++] = wr.GreaterThan, this.value.length + 2;
    }, n2.of = function(t3) {
      return new n2(t3);
    }, n2.fromText = function(t3) {
      for (var e2 = J(t3), r2 = "", i2 = 0, o2 = e2.length; i2 < o2; i2++) r2 += v(e2[i2], 4);
      return new n2(r2);
    }, n2;
  })(fo);
  var $o = (function() {
    function t2(t3, e2) {
      this.encoding = t3 === un.ZapfDingbats ? mn.ZapfDingbats : t3 === un.Symbol ? mn.Symbol : mn.WinAnsi, this.font = pn.load(t3), this.fontName = this.font.FontName, this.customName = e2;
    }
    return t2.prototype.encodeText = function(t3) {
      for (var e2 = this.encodeTextAsGlyphs(t3), n2 = new Array(e2.length), r2 = 0, i2 = e2.length; r2 < i2; r2++) n2[r2] = y(e2[r2].code);
      return Qo.of(n2.join(""));
    }, t2.prototype.widthOfTextAtSize = function(t3, e2) {
      for (var n2 = this.encodeTextAsGlyphs(t3), r2 = 0, i2 = 0, o2 = n2.length; i2 < o2; i2++) {
        var a2 = n2[i2].name, s2 = (n2[i2 + 1] || {}).name, h2 = this.font.getXAxisKerningForPair(a2, s2) || 0;
        r2 += this.widthOfGlyph(a2) + h2;
      }
      return r2 * (e2 / 1e3);
    }, t2.prototype.heightOfFontAtSize = function(t3, e2) {
      void 0 === e2 && (e2 = {});
      var n2 = e2.descender, r2 = void 0 === n2 || n2, i2 = this.font, o2 = i2.Ascender, a2 = i2.Descender, s2 = i2.FontBBox, h2 = (o2 || s2[3]) - (a2 || s2[1]);
      return r2 || (h2 += a2 || 0), h2 / 1e3 * t3;
    }, t2.prototype.sizeOfFontAtHeight = function(t3) {
      var e2 = this.font, n2 = e2.Ascender, r2 = e2.Descender, i2 = e2.FontBBox;
      return 1e3 * t3 / ((n2 || i2[3]) - (r2 || i2[1]));
    }, t2.prototype.embedIntoContext = function(t3, e2) {
      var n2 = t3.obj({ Type: "Font", Subtype: "Type1", BaseFont: this.customName || this.fontName, Encoding: this.encoding === mn.WinAnsi ? "WinAnsiEncoding" : void 0 });
      return e2 ? (t3.assign(e2, n2), e2) : t3.register(n2);
    }, t2.prototype.widthOfGlyph = function(t3) {
      return this.font.getWidthOfGlyph(t3) || 250;
    }, t2.prototype.encodeTextAsGlyphs = function(t3) {
      for (var e2 = Array.from(t3), n2 = new Array(e2.length), r2 = 0, i2 = e2.length; r2 < i2; r2++) {
        var o2 = g(e2[r2]);
        n2[r2] = this.encoding.encodeUnicodeCodePoint(o2);
      }
      return n2;
    }, t2.for = function(e2, n2) {
      return new t2(e2, n2);
    }, t2;
  })();
  var ta = function(t2) {
    return "/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo <<\n  /Registry (Adobe)\n  /Ordering (UCS)\n  /Supplement 0\n>> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000><ffff>\nendcodespacerange\n" + t2.length + " beginbfchar\n" + t2.map((function(t3) {
      return t3[0] + " " + t3[1];
    })).join("\n") + "\nendbfchar\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend";
  };
  var ea = function() {
    for (var t2 = [], e2 = 0; e2 < arguments.length; e2++) t2[e2] = arguments[e2];
    return "<" + t2.join("") + ">";
  };
  var na = function(t2) {
    return v(t2, 4);
  };
  var ra = function(t2) {
    if (Q(t2)) return na(t2);
    if ($(t2)) {
      var e2 = tt(t2), n2 = et(t2);
      return "" + na(e2) + na(n2);
    }
    var r2 = y(t2);
    throw new Error("0x" + r2 + " is not a valid UTF-8 or UTF-16 codepoint.");
  };
  var ia = (function(t2) {
    function n2(e2) {
      var n3 = t2.call(this) || this;
      return n3.value = e2, n3;
    }
    return e(n2, t2), n2.prototype.asBytes = function() {
      for (var t3 = [], e2 = "", n3 = false, r2 = function(e3) {
        void 0 !== e3 && t3.push(e3), n3 = false;
      }, i2 = 0, o2 = this.value.length; i2 < o2; i2++) {
        var a2 = this.value[i2], s2 = p(a2), h2 = this.value[i2 + 1];
        n3 ? s2 === wr.Newline || s2 === wr.CarriageReturn ? r2() : s2 === wr.n ? r2(wr.Newline) : s2 === wr.r ? r2(wr.CarriageReturn) : s2 === wr.t ? r2(wr.Tab) : s2 === wr.b ? r2(wr.Backspace) : s2 === wr.f ? r2(wr.FormFeed) : s2 === wr.LeftParen ? r2(wr.LeftParen) : s2 === wr.RightParen ? r2(wr.RightParen) : s2 === wr.Backspace ? r2(wr.BackSlash) : s2 >= wr.Zero && s2 <= wr.Seven ? 3 !== (e2 += a2).length && h2 >= "0" && h2 <= "7" || (r2(parseInt(e2, 8)), e2 = "") : r2(s2) : s2 === wr.BackSlash ? n3 = true : r2(s2);
      }
      return new Uint8Array(t3);
    }, n2.prototype.decodeText = function() {
      var t3 = this.asBytes();
      return ut(t3) ? rt(t3) : Ln(t3);
    }, n2.prototype.decodeDate = function() {
      var t3 = this.decodeText(), e2 = D(t3);
      if (!e2) throw new nr(t3);
      return e2;
    }, n2.prototype.asString = function() {
      return this.value;
    }, n2.prototype.clone = function() {
      return n2.of(this.value);
    }, n2.prototype.toString = function() {
      return "(" + this.value + ")";
    }, n2.prototype.sizeInBytes = function() {
      return this.value.length + 2;
    }, n2.prototype.copyBytesInto = function(t3, e2) {
      return t3[e2++] = wr.LeftParen, e2 += x(this.value, t3, e2), t3[e2++] = wr.RightParen, this.value.length + 2;
    }, n2.of = function(t3) {
      return new n2(t3);
    }, n2.fromDate = function(t3) {
      return new n2("D:" + w(String(t3.getUTCFullYear()), 4, "0") + w(String(t3.getUTCMonth() + 1), 2, "0") + w(String(t3.getUTCDate()), 2, "0") + w(String(t3.getUTCHours()), 2, "0") + w(String(t3.getUTCMinutes()), 2, "0") + w(String(t3.getUTCSeconds()), 2, "0") + "Z");
    }, n2;
  })(fo);
  var oa = (function() {
    function t2(t3, e2, n2, r2) {
      var i2 = this;
      this.allGlyphsInFontSortedById = function() {
        for (var t4 = new Array(i2.font.characterSet.length), e3 = 0, n3 = t4.length; e3 < n3; e3++) {
          var r3 = i2.font.characterSet[e3];
          t4[e3] = i2.font.glyphForCodePoint(r3);
        }
        return q(t4.sort(W), (function(t5) {
          return t5.id;
        }));
      }, this.font = t3, this.scale = 1e3 / this.font.unitsPerEm, this.fontData = e2, this.fontName = this.font.postscriptName || "Font", this.customName = n2, this.fontFeatures = r2, this.baseFontName = "", this.glyphCache = Gn.populatedBy(this.allGlyphsInFontSortedById);
    }
    return t2.for = function(e2, n2, o2, a2) {
      return r(this, void 0, void 0, (function() {
        return i(this, (function(r2) {
          switch (r2.label) {
            case 0:
              return [4, e2.create(n2)];
            case 1:
              return [2, new t2(r2.sent(), n2, o2, a2)];
          }
        }));
      }));
    }, t2.prototype.encodeText = function(t3) {
      for (var e2 = this.font.layout(t3, this.fontFeatures).glyphs, n2 = new Array(e2.length), r2 = 0, i2 = e2.length; r2 < i2; r2++) n2[r2] = v(e2[r2].id, 4);
      return Qo.of(n2.join(""));
    }, t2.prototype.widthOfTextAtSize = function(t3, e2) {
      for (var n2 = this.font.layout(t3, this.fontFeatures).glyphs, r2 = 0, i2 = 0, o2 = n2.length; i2 < o2; i2++) r2 += n2[i2].advanceWidth * this.scale;
      return r2 * (e2 / 1e3);
    }, t2.prototype.heightOfFontAtSize = function(t3, e2) {
      void 0 === e2 && (e2 = {});
      var n2 = e2.descender, r2 = void 0 === n2 || n2, i2 = this.font, o2 = i2.ascent, a2 = i2.descent, s2 = i2.bbox, h2 = (o2 || s2.maxY) * this.scale - (a2 || s2.minY) * this.scale;
      return r2 || (h2 -= Math.abs(a2) || 0), h2 / 1e3 * t3;
    }, t2.prototype.sizeOfFontAtHeight = function(t3) {
      var e2 = this.font, n2 = e2.ascent, r2 = e2.descent, i2 = e2.bbox;
      return 1e3 * t3 / ((n2 || i2.maxY) * this.scale - (r2 || i2.minY) * this.scale);
    }, t2.prototype.embedIntoContext = function(t3, e2) {
      return this.baseFontName = this.customName || t3.addRandomSuffix(this.fontName), this.embedFontDict(t3, e2);
    }, t2.prototype.embedFontDict = function(t3, e2) {
      return r(this, void 0, void 0, (function() {
        var n2, r2, o2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              return [4, this.embedCIDFontDict(t3)];
            case 1:
              return n2 = i2.sent(), r2 = this.embedUnicodeCmap(t3), o2 = t3.obj({ Type: "Font", Subtype: "Type0", BaseFont: this.baseFontName, Encoding: "Identity-H", DescendantFonts: [n2], ToUnicode: r2 }), e2 ? (t3.assign(e2, o2), [2, e2]) : [2, t3.register(o2)];
          }
        }));
      }));
    }, t2.prototype.isCFF = function() {
      return this.font.cff;
    }, t2.prototype.embedCIDFontDict = function(t3) {
      return r(this, void 0, void 0, (function() {
        var e2, n2;
        return i(this, (function(r2) {
          switch (r2.label) {
            case 0:
              return [4, this.embedFontDescriptor(t3)];
            case 1:
              return e2 = r2.sent(), n2 = t3.obj({ Type: "Font", Subtype: this.isCFF() ? "CIDFontType0" : "CIDFontType2", CIDToGIDMap: "Identity", BaseFont: this.baseFontName, CIDSystemInfo: { Registry: ia.of("Adobe"), Ordering: ia.of("Identity"), Supplement: 0 }, FontDescriptor: e2, W: this.computeWidths() }), [2, t3.register(n2)];
          }
        }));
      }));
    }, t2.prototype.embedFontDescriptor = function(t3) {
      return r(this, void 0, void 0, (function() {
        var e2, n2, r2, o2, a2, s2, h2, l2, u2, c2, d2, f2, p2, g2, v2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              return [4, this.embedFontStream(t3)];
            case 1:
              return e2 = i2.sent(), n2 = this.scale, r2 = this.font, o2 = r2.italicAngle, a2 = r2.ascent, s2 = r2.descent, h2 = r2.capHeight, l2 = r2.xHeight, u2 = this.font.bbox, c2 = u2.minX, d2 = u2.minY, f2 = u2.maxX, p2 = u2.maxY, g2 = t3.obj(((v2 = { Type: "FontDescriptor", FontName: this.baseFontName, Flags: (w2 = this.font, x2 = w2["OS/2"] ? w2["OS/2"].sFamilyClass : 0, y2 = { fixedPitch: w2.post.isFixedPitch, serif: 1 <= x2 && x2 <= 7, symbolic: true, script: 10 === x2, italic: w2.head.macStyle.italic }, m2 = 0, b2 = function(t4) {
                m2 |= 1 << t4 - 1;
              }, y2.fixedPitch && b2(1), y2.serif && b2(2), y2.symbolic && b2(3), y2.script && b2(4), y2.nonsymbolic && b2(6), y2.italic && b2(7), y2.allCap && b2(17), y2.smallCap && b2(18), y2.forceBold && b2(19), m2), FontBBox: [c2 * n2, d2 * n2, f2 * n2, p2 * n2], ItalicAngle: o2, Ascent: a2 * n2, Descent: s2 * n2, CapHeight: (h2 || a2) * n2, XHeight: (l2 || 0) * n2, StemV: 0 })[this.isCFF() ? "FontFile3" : "FontFile2"] = e2, v2)), [2, t3.register(g2)];
          }
          var y2, m2, b2, w2, x2;
        }));
      }));
    }, t2.prototype.serializeFont = function() {
      return r(this, void 0, void 0, (function() {
        return i(this, (function(t3) {
          return [2, this.fontData];
        }));
      }));
    }, t2.prototype.embedFontStream = function(t3) {
      return r(this, void 0, void 0, (function() {
        var e2, n2, r2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              return r2 = (n2 = t3).flateStream, [4, this.serializeFont()];
            case 1:
              return e2 = r2.apply(n2, [i2.sent(), { Subtype: this.isCFF() ? "CIDFontType0C" : void 0 }]), [2, t3.register(e2)];
          }
        }));
      }));
    }, t2.prototype.embedUnicodeCmap = function(t3) {
      var e2 = (function(t4, e3) {
        for (var n3 = new Array(t4.length), r2 = 0, i2 = t4.length; r2 < i2; r2++) {
          var o2 = t4[r2], a2 = ea(na(e3(o2))), s2 = ea.apply(void 0, o2.codePoints.map(ra));
          n3[r2] = [a2, s2];
        }
        return ta(n3);
      })(this.glyphCache.access(), this.glyphId.bind(this)), n2 = t3.flateStream(e2);
      return t3.register(n2);
    }, t2.prototype.glyphId = function(t3) {
      return t3 ? t3.id : -1;
    }, t2.prototype.computeWidths = function() {
      for (var t3 = this.glyphCache.access(), e2 = [], n2 = [], r2 = 0, i2 = t3.length; r2 < i2; r2++) {
        var o2 = t3[r2], a2 = t3[r2 - 1], s2 = this.glyphId(o2), h2 = this.glyphId(a2);
        0 === r2 ? e2.push(s2) : s2 - h2 != 1 && (e2.push(n2), e2.push(s2), n2 = []), n2.push(o2.advanceWidth * this.scale);
      }
      return e2.push(n2), e2;
    }, t2;
  })();
  var aa = (function(t2) {
    function n2(e2, n3, r2, i2) {
      var o2 = t2.call(this, e2, n3, r2, i2) || this;
      return o2.subset = o2.font.createSubset(), o2.glyphs = [], o2.glyphCache = Gn.populatedBy((function() {
        return o2.glyphs;
      })), o2.glyphIdMap = /* @__PURE__ */ new Map(), o2;
    }
    return e(n2, t2), n2.for = function(t3, e2, o2, a2) {
      return r(this, void 0, void 0, (function() {
        return i(this, (function(r2) {
          switch (r2.label) {
            case 0:
              return [4, t3.create(e2)];
            case 1:
              return [2, new n2(r2.sent(), e2, o2, a2)];
          }
        }));
      }));
    }, n2.prototype.encodeText = function(t3) {
      for (var e2 = this.font.layout(t3, this.fontFeatures).glyphs, n3 = new Array(e2.length), r2 = 0, i2 = e2.length; r2 < i2; r2++) {
        var o2 = e2[r2], a2 = this.subset.includeGlyph(o2);
        this.glyphs[a2 - 1] = o2, this.glyphIdMap.set(o2.id, a2), n3[r2] = v(a2, 4);
      }
      return this.glyphCache.invalidate(), Qo.of(n3.join(""));
    }, n2.prototype.isCFF = function() {
      return this.subset.cff;
    }, n2.prototype.glyphId = function(t3) {
      return t3 ? this.glyphIdMap.get(t3.id) : -1;
    }, n2.prototype.serializeFont = function() {
      var t3 = this;
      return new Promise((function(e2, n3) {
        var r2 = [];
        t3.subset.encodeStream().on("data", (function(t4) {
          return r2.push(t4);
        })).on("end", (function() {
          return e2(U(r2));
        })).on("error", (function(t4) {
          return n3(t4);
        }));
      }));
    }, n2;
  })(oa);
  !(function(t2) {
    t2.Source = "Source", t2.Data = "Data", t2.Alternative = "Alternative", t2.Supplement = "Supplement", t2.EncryptedPayload = "EncryptedPayload", t2.FormData = "EncryptedPayload", t2.Schema = "Schema", t2.Unspecified = "Unspecified";
  })(Zo || (Zo = {}));
  var sa;
  var ha = (function() {
    function t2(t3, e2, n2) {
      void 0 === n2 && (n2 = {}), this.fileData = t3, this.fileName = e2, this.options = n2;
    }
    return t2.for = function(e2, n2, r2) {
      return void 0 === r2 && (r2 = {}), new t2(e2, n2, r2);
    }, t2.prototype.embedIntoContext = function(t3, e2) {
      return r(this, void 0, void 0, (function() {
        var n2, r2, o2, a2, s2, h2, l2, u2, c2;
        return i(this, (function(i2) {
          return n2 = this.options, r2 = n2.mimeType, o2 = n2.description, a2 = n2.creationDate, s2 = n2.modificationDate, h2 = n2.afRelationship, l2 = t3.flateStream(this.fileData, { Type: "EmbeddedFile", Subtype: null != r2 ? r2 : void 0, Params: { Size: this.fileData.length, CreationDate: a2 ? ia.fromDate(a2) : void 0, ModDate: s2 ? ia.fromDate(s2) : void 0 } }), u2 = t3.register(l2), c2 = t3.obj({ Type: "Filespec", F: ia.of(this.fileName), UF: Qo.fromText(this.fileName), EF: { F: u2 }, Desc: o2 ? Qo.fromText(o2) : void 0, AFRelationship: null != h2 ? h2 : void 0 }), e2 ? (t3.assign(e2, c2), [2, e2]) : [2, t3.register(c2)];
        }));
      }));
    }, t2;
  })();
  var la = [65472, 65473, 65474, 65475, 65477, 65478, 65479, 65480, 65481, 65482, 65483, 65484, 65485, 65486, 65487];
  !(function(t2) {
    t2.DeviceGray = "DeviceGray", t2.DeviceRGB = "DeviceRGB", t2.DeviceCMYK = "DeviceCMYK";
  })(sa || (sa = {}));
  var ua = { 1: sa.DeviceGray, 3: sa.DeviceRGB, 4: sa.DeviceCMYK };
  var ca = (function() {
    function t2(t3, e2, n2, r2, i2) {
      this.imageData = t3, this.bitsPerComponent = e2, this.width = n2, this.height = r2, this.colorSpace = i2;
    }
    return t2.for = function(e2) {
      return r(this, void 0, void 0, (function() {
        var n2, r2, o2, a2, s2, h2, l2, u2;
        return i(this, (function(i2) {
          if (n2 = new DataView(e2.buffer), 65496 !== n2.getUint16(0)) throw new Error("SOI not found in JPEG");
          for (r2 = 2; r2 < n2.byteLength && (o2 = n2.getUint16(r2), r2 += 2, !la.includes(o2)); ) r2 += n2.getUint16(r2);
          if (!la.includes(o2)) throw new Error("Invalid JPEG");
          if (r2 += 2, a2 = n2.getUint8(r2++), s2 = n2.getUint16(r2), r2 += 2, h2 = n2.getUint16(r2), r2 += 2, l2 = n2.getUint8(r2++), !(u2 = ua[l2])) throw new Error("Unknown JPEG channel.");
          return [2, new t2(e2, a2, h2, s2, u2)];
        }));
      }));
    }, t2.prototype.embedIntoContext = function(t3, e2) {
      return r(this, void 0, void 0, (function() {
        var n2;
        return i(this, (function(r2) {
          return n2 = t3.stream(this.imageData, { Type: "XObject", Subtype: "Image", BitsPerComponent: this.bitsPerComponent, Width: this.width, Height: this.height, ColorSpace: this.colorSpace, Filter: "DCTDecode", Decode: this.colorSpace === sa.DeviceCMYK ? [1, 0, 1, 0, 1, 0, 1, 0] : void 0 }), e2 ? (t3.assign(e2, n2), [2, e2]) : [2, t3.register(n2)];
        }));
      }));
    }, t2;
  })();
  var da = gt((function(t2, e2) {
    var n2 = "undefined" != typeof Uint8Array && "undefined" != typeof Uint16Array && "undefined" != typeof Int32Array;
    function r2(t3, e3) {
      return Object.prototype.hasOwnProperty.call(t3, e3);
    }
    e2.assign = function(t3) {
      for (var e3 = Array.prototype.slice.call(arguments, 1); e3.length; ) {
        var n3 = e3.shift();
        if (n3) {
          if ("object" != typeof n3) throw new TypeError(n3 + "must be non-object");
          for (var i3 in n3) r2(n3, i3) && (t3[i3] = n3[i3]);
        }
      }
      return t3;
    }, e2.shrinkBuf = function(t3, e3) {
      return t3.length === e3 ? t3 : t3.subarray ? t3.subarray(0, e3) : (t3.length = e3, t3);
    };
    var i2 = { arraySet: function(t3, e3, n3, r3, i3) {
      if (e3.subarray && t3.subarray) t3.set(e3.subarray(n3, n3 + r3), i3);
      else for (var o3 = 0; o3 < r3; o3++) t3[i3 + o3] = e3[n3 + o3];
    }, flattenChunks: function(t3) {
      var e3, n3, r3, i3, o3, a2;
      for (r3 = 0, e3 = 0, n3 = t3.length; e3 < n3; e3++) r3 += t3[e3].length;
      for (a2 = new Uint8Array(r3), i3 = 0, e3 = 0, n3 = t3.length; e3 < n3; e3++) o3 = t3[e3], a2.set(o3, i3), i3 += o3.length;
      return a2;
    } }, o2 = { arraySet: function(t3, e3, n3, r3, i3) {
      for (var o3 = 0; o3 < r3; o3++) t3[i3 + o3] = e3[n3 + o3];
    }, flattenChunks: function(t3) {
      return [].concat.apply([], t3);
    } };
    e2.setTyped = function(t3) {
      t3 ? (e2.Buf8 = Uint8Array, e2.Buf16 = Uint16Array, e2.Buf32 = Int32Array, e2.assign(e2, i2)) : (e2.Buf8 = Array, e2.Buf16 = Array, e2.Buf32 = Array, e2.assign(e2, o2));
    }, e2.setTyped(n2);
  }));
  function fa(t2) {
    for (var e2 = t2.length; --e2 >= 0; ) t2[e2] = 0;
  }
  var pa = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  var ga = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  var va = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 7];
  var ya = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  var ma = new Array(576);
  fa(ma);
  var ba = new Array(60);
  fa(ba);
  var wa = new Array(512);
  fa(wa);
  var xa = new Array(256);
  fa(xa);
  var ka = new Array(29);
  fa(ka);
  var Sa;
  var Fa;
  var Ca;
  var Aa = new Array(30);
  function za(t2, e2, n2, r2, i2) {
    this.static_tree = t2, this.extra_bits = e2, this.extra_base = n2, this.elems = r2, this.max_length = i2, this.has_stree = t2 && t2.length;
  }
  function Ta(t2, e2) {
    this.dyn_tree = t2, this.max_code = 0, this.stat_desc = e2;
  }
  function Oa(t2) {
    return t2 < 256 ? wa[t2] : wa[256 + (t2 >>> 7)];
  }
  function Ra(t2, e2) {
    t2.pending_buf[t2.pending++] = 255 & e2, t2.pending_buf[t2.pending++] = e2 >>> 8 & 255;
  }
  function Ba(t2, e2, n2) {
    t2.bi_valid > 16 - n2 ? (t2.bi_buf |= e2 << t2.bi_valid & 65535, Ra(t2, t2.bi_buf), t2.bi_buf = e2 >> 16 - t2.bi_valid, t2.bi_valid += n2 - 16) : (t2.bi_buf |= e2 << t2.bi_valid & 65535, t2.bi_valid += n2);
  }
  function Na(t2, e2, n2) {
    Ba(t2, n2[2 * e2], n2[2 * e2 + 1]);
  }
  function Pa(t2, e2) {
    var n2 = 0;
    do {
      n2 |= 1 & t2, t2 >>>= 1, n2 <<= 1;
    } while (--e2 > 0);
    return n2 >>> 1;
  }
  function Da(t2, e2, n2) {
    var r2, i2, o2 = new Array(16), a2 = 0;
    for (r2 = 1; r2 <= 15; r2++) o2[r2] = a2 = a2 + n2[r2 - 1] << 1;
    for (i2 = 0; i2 <= e2; i2++) {
      var s2 = t2[2 * i2 + 1];
      0 !== s2 && (t2[2 * i2] = Pa(o2[s2]++, s2));
    }
  }
  function ja(t2) {
    var e2;
    for (e2 = 0; e2 < 286; e2++) t2.dyn_ltree[2 * e2] = 0;
    for (e2 = 0; e2 < 30; e2++) t2.dyn_dtree[2 * e2] = 0;
    for (e2 = 0; e2 < 19; e2++) t2.bl_tree[2 * e2] = 0;
    t2.dyn_ltree[512] = 1, t2.opt_len = t2.static_len = 0, t2.last_lit = t2.matches = 0;
  }
  function Ea(t2) {
    t2.bi_valid > 8 ? Ra(t2, t2.bi_buf) : t2.bi_valid > 0 && (t2.pending_buf[t2.pending++] = t2.bi_buf), t2.bi_buf = 0, t2.bi_valid = 0;
  }
  function Ia(t2, e2, n2, r2) {
    var i2 = 2 * e2, o2 = 2 * n2;
    return t2[i2] < t2[o2] || t2[i2] === t2[o2] && r2[e2] <= r2[n2];
  }
  function Ma(t2, e2, n2) {
    for (var r2 = t2.heap[n2], i2 = n2 << 1; i2 <= t2.heap_len && (i2 < t2.heap_len && Ia(e2, t2.heap[i2 + 1], t2.heap[i2], t2.depth) && i2++, !Ia(e2, r2, t2.heap[i2], t2.depth)); ) t2.heap[n2] = t2.heap[i2], n2 = i2, i2 <<= 1;
    t2.heap[n2] = r2;
  }
  function Ua(t2, e2, n2) {
    var r2, i2, o2, a2, s2 = 0;
    if (0 !== t2.last_lit) do {
      r2 = t2.pending_buf[t2.d_buf + 2 * s2] << 8 | t2.pending_buf[t2.d_buf + 2 * s2 + 1], i2 = t2.pending_buf[t2.l_buf + s2], s2++, 0 === r2 ? Na(t2, i2, e2) : (Na(t2, (o2 = xa[i2]) + 256 + 1, e2), 0 !== (a2 = pa[o2]) && Ba(t2, i2 -= ka[o2], a2), Na(t2, o2 = Oa(--r2), n2), 0 !== (a2 = ga[o2]) && Ba(t2, r2 -= Aa[o2], a2));
    } while (s2 < t2.last_lit);
    Na(t2, 256, e2);
  }
  function Va(t2, e2) {
    var n2, r2, i2, o2 = e2.dyn_tree, a2 = e2.stat_desc.static_tree, s2 = e2.stat_desc.has_stree, h2 = e2.stat_desc.elems, l2 = -1;
    for (t2.heap_len = 0, t2.heap_max = 573, n2 = 0; n2 < h2; n2++) 0 !== o2[2 * n2] ? (t2.heap[++t2.heap_len] = l2 = n2, t2.depth[n2] = 0) : o2[2 * n2 + 1] = 0;
    for (; t2.heap_len < 2; ) o2[2 * (i2 = t2.heap[++t2.heap_len] = l2 < 2 ? ++l2 : 0)] = 1, t2.depth[i2] = 0, t2.opt_len--, s2 && (t2.static_len -= a2[2 * i2 + 1]);
    for (e2.max_code = l2, n2 = t2.heap_len >> 1; n2 >= 1; n2--) Ma(t2, o2, n2);
    i2 = h2;
    do {
      n2 = t2.heap[1], t2.heap[1] = t2.heap[t2.heap_len--], Ma(t2, o2, 1), r2 = t2.heap[1], t2.heap[--t2.heap_max] = n2, t2.heap[--t2.heap_max] = r2, o2[2 * i2] = o2[2 * n2] + o2[2 * r2], t2.depth[i2] = (t2.depth[n2] >= t2.depth[r2] ? t2.depth[n2] : t2.depth[r2]) + 1, o2[2 * n2 + 1] = o2[2 * r2 + 1] = i2, t2.heap[1] = i2++, Ma(t2, o2, 1);
    } while (t2.heap_len >= 2);
    t2.heap[--t2.heap_max] = t2.heap[1], (function(t3, e3) {
      var n3, r3, i3, o3, a3, s3, h3 = e3.dyn_tree, l3 = e3.max_code, u2 = e3.stat_desc.static_tree, c2 = e3.stat_desc.has_stree, d2 = e3.stat_desc.extra_bits, f2 = e3.stat_desc.extra_base, p2 = e3.stat_desc.max_length, g2 = 0;
      for (o3 = 0; o3 <= 15; o3++) t3.bl_count[o3] = 0;
      for (h3[2 * t3.heap[t3.heap_max] + 1] = 0, n3 = t3.heap_max + 1; n3 < 573; n3++) (o3 = h3[2 * h3[2 * (r3 = t3.heap[n3]) + 1] + 1] + 1) > p2 && (o3 = p2, g2++), h3[2 * r3 + 1] = o3, r3 > l3 || (t3.bl_count[o3]++, a3 = 0, r3 >= f2 && (a3 = d2[r3 - f2]), s3 = h3[2 * r3], t3.opt_len += s3 * (o3 + a3), c2 && (t3.static_len += s3 * (u2[2 * r3 + 1] + a3)));
      if (0 !== g2) {
        do {
          for (o3 = p2 - 1; 0 === t3.bl_count[o3]; ) o3--;
          t3.bl_count[o3]--, t3.bl_count[o3 + 1] += 2, t3.bl_count[p2]--, g2 -= 2;
        } while (g2 > 0);
        for (o3 = p2; 0 !== o3; o3--) for (r3 = t3.bl_count[o3]; 0 !== r3; ) (i3 = t3.heap[--n3]) > l3 || (h3[2 * i3 + 1] !== o3 && (t3.opt_len += (o3 - h3[2 * i3 + 1]) * h3[2 * i3], h3[2 * i3 + 1] = o3), r3--);
      }
    })(t2, e2), Da(o2, l2, t2.bl_count);
  }
  function Wa(t2, e2, n2) {
    var r2, i2, o2 = -1, a2 = e2[1], s2 = 0, h2 = 7, l2 = 4;
    for (0 === a2 && (h2 = 138, l2 = 3), e2[2 * (n2 + 1) + 1] = 65535, r2 = 0; r2 <= n2; r2++) i2 = a2, a2 = e2[2 * (r2 + 1) + 1], ++s2 < h2 && i2 === a2 || (s2 < l2 ? t2.bl_tree[2 * i2] += s2 : 0 !== i2 ? (i2 !== o2 && t2.bl_tree[2 * i2]++, t2.bl_tree[32]++) : s2 <= 10 ? t2.bl_tree[34]++ : t2.bl_tree[36]++, s2 = 0, o2 = i2, 0 === a2 ? (h2 = 138, l2 = 3) : i2 === a2 ? (h2 = 6, l2 = 3) : (h2 = 7, l2 = 4));
  }
  function qa(t2, e2, n2) {
    var r2, i2, o2 = -1, a2 = e2[1], s2 = 0, h2 = 7, l2 = 4;
    for (0 === a2 && (h2 = 138, l2 = 3), r2 = 0; r2 <= n2; r2++) if (i2 = a2, a2 = e2[2 * (r2 + 1) + 1], !(++s2 < h2 && i2 === a2)) {
      if (s2 < l2) do {
        Na(t2, i2, t2.bl_tree);
      } while (0 != --s2);
      else 0 !== i2 ? (i2 !== o2 && (Na(t2, i2, t2.bl_tree), s2--), Na(t2, 16, t2.bl_tree), Ba(t2, s2 - 3, 2)) : s2 <= 10 ? (Na(t2, 17, t2.bl_tree), Ba(t2, s2 - 3, 3)) : (Na(t2, 18, t2.bl_tree), Ba(t2, s2 - 11, 7));
      s2 = 0, o2 = i2, 0 === a2 ? (h2 = 138, l2 = 3) : i2 === a2 ? (h2 = 6, l2 = 3) : (h2 = 7, l2 = 4);
    }
  }
  fa(Aa);
  var Ka = false;
  function La(t2, e2, n2, r2) {
    Ba(t2, 0 + (r2 ? 1 : 0), 3), (function(t3, e3, n3, r3) {
      Ea(t3), r3 && (Ra(t3, n3), Ra(t3, ~n3)), da.arraySet(t3.pending_buf, t3.window, e3, n3, t3.pending), t3.pending += n3;
    })(t2, e2, n2, true);
  }
  var Ga = { _tr_init: function(t2) {
    Ka || (!(function() {
      var t3, e2, n2, r2, i2, o2 = new Array(16);
      for (n2 = 0, r2 = 0; r2 < 28; r2++) for (ka[r2] = n2, t3 = 0; t3 < 1 << pa[r2]; t3++) xa[n2++] = r2;
      for (xa[n2 - 1] = r2, i2 = 0, r2 = 0; r2 < 16; r2++) for (Aa[r2] = i2, t3 = 0; t3 < 1 << ga[r2]; t3++) wa[i2++] = r2;
      for (i2 >>= 7; r2 < 30; r2++) for (Aa[r2] = i2 << 7, t3 = 0; t3 < 1 << ga[r2] - 7; t3++) wa[256 + i2++] = r2;
      for (e2 = 0; e2 <= 15; e2++) o2[e2] = 0;
      for (t3 = 0; t3 <= 143; ) ma[2 * t3 + 1] = 8, t3++, o2[8]++;
      for (; t3 <= 255; ) ma[2 * t3 + 1] = 9, t3++, o2[9]++;
      for (; t3 <= 279; ) ma[2 * t3 + 1] = 7, t3++, o2[7]++;
      for (; t3 <= 287; ) ma[2 * t3 + 1] = 8, t3++, o2[8]++;
      for (Da(ma, 287, o2), t3 = 0; t3 < 30; t3++) ba[2 * t3 + 1] = 5, ba[2 * t3] = Pa(t3, 5);
      Sa = new za(ma, pa, 257, 286, 15), Fa = new za(ba, ga, 0, 30, 15), Ca = new za(new Array(0), va, 0, 19, 7);
    })(), Ka = true), t2.l_desc = new Ta(t2.dyn_ltree, Sa), t2.d_desc = new Ta(t2.dyn_dtree, Fa), t2.bl_desc = new Ta(t2.bl_tree, Ca), t2.bi_buf = 0, t2.bi_valid = 0, ja(t2);
  }, _tr_stored_block: La, _tr_flush_block: function(t2, e2, n2, r2) {
    var i2, o2, a2 = 0;
    t2.level > 0 ? (2 === t2.strm.data_type && (t2.strm.data_type = (function(t3) {
      var e3, n3 = 4093624447;
      for (e3 = 0; e3 <= 31; e3++, n3 >>>= 1) if (1 & n3 && 0 !== t3.dyn_ltree[2 * e3]) return 0;
      if (0 !== t3.dyn_ltree[18] || 0 !== t3.dyn_ltree[20] || 0 !== t3.dyn_ltree[26]) return 1;
      for (e3 = 32; e3 < 256; e3++) if (0 !== t3.dyn_ltree[2 * e3]) return 1;
      return 0;
    })(t2)), Va(t2, t2.l_desc), Va(t2, t2.d_desc), a2 = (function(t3) {
      var e3;
      for (Wa(t3, t3.dyn_ltree, t3.l_desc.max_code), Wa(t3, t3.dyn_dtree, t3.d_desc.max_code), Va(t3, t3.bl_desc), e3 = 18; e3 >= 3 && 0 === t3.bl_tree[2 * ya[e3] + 1]; e3--) ;
      return t3.opt_len += 3 * (e3 + 1) + 5 + 5 + 4, e3;
    })(t2), i2 = t2.opt_len + 3 + 7 >>> 3, (o2 = t2.static_len + 3 + 7 >>> 3) <= i2 && (i2 = o2)) : i2 = o2 = n2 + 5, n2 + 4 <= i2 && -1 !== e2 ? La(t2, e2, n2, r2) : 4 === t2.strategy || o2 === i2 ? (Ba(t2, 2 + (r2 ? 1 : 0), 3), Ua(t2, ma, ba)) : (Ba(t2, 4 + (r2 ? 1 : 0), 3), (function(t3, e3, n3, r3) {
      var i3;
      for (Ba(t3, e3 - 257, 5), Ba(t3, n3 - 1, 5), Ba(t3, r3 - 4, 4), i3 = 0; i3 < r3; i3++) Ba(t3, t3.bl_tree[2 * ya[i3] + 1], 3);
      qa(t3, t3.dyn_ltree, e3 - 1), qa(t3, t3.dyn_dtree, n3 - 1);
    })(t2, t2.l_desc.max_code + 1, t2.d_desc.max_code + 1, a2 + 1), Ua(t2, t2.dyn_ltree, t2.dyn_dtree)), ja(t2), r2 && Ea(t2);
  }, _tr_tally: function(t2, e2, n2) {
    return t2.pending_buf[t2.d_buf + 2 * t2.last_lit] = e2 >>> 8 & 255, t2.pending_buf[t2.d_buf + 2 * t2.last_lit + 1] = 255 & e2, t2.pending_buf[t2.l_buf + t2.last_lit] = 255 & n2, t2.last_lit++, 0 === e2 ? t2.dyn_ltree[2 * n2]++ : (t2.matches++, e2--, t2.dyn_ltree[2 * (xa[n2] + 256 + 1)]++, t2.dyn_dtree[2 * Oa(e2)]++), t2.last_lit === t2.lit_bufsize - 1;
  }, _tr_align: function(t2) {
    Ba(t2, 2, 3), Na(t2, 256, ma), (function(t3) {
      16 === t3.bi_valid ? (Ra(t3, t3.bi_buf), t3.bi_buf = 0, t3.bi_valid = 0) : t3.bi_valid >= 8 && (t3.pending_buf[t3.pending++] = 255 & t3.bi_buf, t3.bi_buf >>= 8, t3.bi_valid -= 8);
    })(t2);
  } };
  var Ha = function(t2, e2, n2, r2) {
    for (var i2 = 65535 & t2 | 0, o2 = t2 >>> 16 & 65535 | 0, a2 = 0; 0 !== n2; ) {
      n2 -= a2 = n2 > 2e3 ? 2e3 : n2;
      do {
        o2 = o2 + (i2 = i2 + e2[r2++] | 0) | 0;
      } while (--a2);
      i2 %= 65521, o2 %= 65521;
    }
    return i2 | o2 << 16 | 0;
  };
  var _a = (function() {
    for (var t2, e2 = [], n2 = 0; n2 < 256; n2++) {
      t2 = n2;
      for (var r2 = 0; r2 < 8; r2++) t2 = 1 & t2 ? 3988292384 ^ t2 >>> 1 : t2 >>> 1;
      e2[n2] = t2;
    }
    return e2;
  })();
  var Xa;
  var Za = function(t2, e2, n2, r2) {
    var i2 = _a, o2 = r2 + n2;
    t2 ^= -1;
    for (var a2 = r2; a2 < o2; a2++) t2 = t2 >>> 8 ^ i2[255 & (t2 ^ e2[a2])];
    return -1 ^ t2;
  };
  var Ya = { 2: "need dictionary", 1: "stream end", 0: "", "-1": "file error", "-2": "stream error", "-3": "data error", "-4": "insufficient memory", "-5": "buffer error", "-6": "incompatible version" };
  function Ja(t2, e2) {
    return t2.msg = Ya[e2], e2;
  }
  function Qa(t2) {
    return (t2 << 1) - (t2 > 4 ? 9 : 0);
  }
  function $a(t2) {
    for (var e2 = t2.length; --e2 >= 0; ) t2[e2] = 0;
  }
  function ts(t2) {
    var e2 = t2.state, n2 = e2.pending;
    n2 > t2.avail_out && (n2 = t2.avail_out), 0 !== n2 && (da.arraySet(t2.output, e2.pending_buf, e2.pending_out, n2, t2.next_out), t2.next_out += n2, e2.pending_out += n2, t2.total_out += n2, t2.avail_out -= n2, e2.pending -= n2, 0 === e2.pending && (e2.pending_out = 0));
  }
  function es(t2, e2) {
    Ga._tr_flush_block(t2, t2.block_start >= 0 ? t2.block_start : -1, t2.strstart - t2.block_start, e2), t2.block_start = t2.strstart, ts(t2.strm);
  }
  function ns(t2, e2) {
    t2.pending_buf[t2.pending++] = e2;
  }
  function rs(t2, e2) {
    t2.pending_buf[t2.pending++] = e2 >>> 8 & 255, t2.pending_buf[t2.pending++] = 255 & e2;
  }
  function is(t2, e2, n2, r2) {
    var i2 = t2.avail_in;
    return i2 > r2 && (i2 = r2), 0 === i2 ? 0 : (t2.avail_in -= i2, da.arraySet(e2, t2.input, t2.next_in, i2, n2), 1 === t2.state.wrap ? t2.adler = Ha(t2.adler, e2, i2, n2) : 2 === t2.state.wrap && (t2.adler = Za(t2.adler, e2, i2, n2)), t2.next_in += i2, t2.total_in += i2, i2);
  }
  function os(t2, e2) {
    var n2, r2, i2 = t2.max_chain_length, o2 = t2.strstart, a2 = t2.prev_length, s2 = t2.nice_match, h2 = t2.strstart > t2.w_size - 262 ? t2.strstart - (t2.w_size - 262) : 0, l2 = t2.window, u2 = t2.w_mask, c2 = t2.prev, d2 = t2.strstart + 258, f2 = l2[o2 + a2 - 1], p2 = l2[o2 + a2];
    t2.prev_length >= t2.good_match && (i2 >>= 2), s2 > t2.lookahead && (s2 = t2.lookahead);
    do {
      if (l2[(n2 = e2) + a2] === p2 && l2[n2 + a2 - 1] === f2 && l2[n2] === l2[o2] && l2[++n2] === l2[o2 + 1]) {
        o2 += 2, n2++;
        do {
        } while (l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && l2[++o2] === l2[++n2] && o2 < d2);
        if (r2 = 258 - (d2 - o2), o2 = d2 - 258, r2 > a2) {
          if (t2.match_start = e2, a2 = r2, r2 >= s2) break;
          f2 = l2[o2 + a2 - 1], p2 = l2[o2 + a2];
        }
      }
    } while ((e2 = c2[e2 & u2]) > h2 && 0 != --i2);
    return a2 <= t2.lookahead ? a2 : t2.lookahead;
  }
  function as(t2) {
    var e2, n2, r2, i2, o2, a2 = t2.w_size;
    do {
      if (i2 = t2.window_size - t2.lookahead - t2.strstart, t2.strstart >= a2 + (a2 - 262)) {
        da.arraySet(t2.window, t2.window, a2, a2, 0), t2.match_start -= a2, t2.strstart -= a2, t2.block_start -= a2, e2 = n2 = t2.hash_size;
        do {
          r2 = t2.head[--e2], t2.head[e2] = r2 >= a2 ? r2 - a2 : 0;
        } while (--n2);
        e2 = n2 = a2;
        do {
          r2 = t2.prev[--e2], t2.prev[e2] = r2 >= a2 ? r2 - a2 : 0;
        } while (--n2);
        i2 += a2;
      }
      if (0 === t2.strm.avail_in) break;
      if (n2 = is(t2.strm, t2.window, t2.strstart + t2.lookahead, i2), t2.lookahead += n2, t2.lookahead + t2.insert >= 3) for (o2 = t2.strstart - t2.insert, t2.ins_h = t2.window[o2], t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[o2 + 1]) & t2.hash_mask; t2.insert && (t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[o2 + 3 - 1]) & t2.hash_mask, t2.prev[o2 & t2.w_mask] = t2.head[t2.ins_h], t2.head[t2.ins_h] = o2, o2++, t2.insert--, !(t2.lookahead + t2.insert < 3)); ) ;
    } while (t2.lookahead < 262 && 0 !== t2.strm.avail_in);
  }
  function ss(t2, e2) {
    for (var n2, r2; ; ) {
      if (t2.lookahead < 262) {
        if (as(t2), t2.lookahead < 262 && 0 === e2) return 1;
        if (0 === t2.lookahead) break;
      }
      if (n2 = 0, t2.lookahead >= 3 && (t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[t2.strstart + 3 - 1]) & t2.hash_mask, n2 = t2.prev[t2.strstart & t2.w_mask] = t2.head[t2.ins_h], t2.head[t2.ins_h] = t2.strstart), 0 !== n2 && t2.strstart - n2 <= t2.w_size - 262 && (t2.match_length = os(t2, n2)), t2.match_length >= 3) if (r2 = Ga._tr_tally(t2, t2.strstart - t2.match_start, t2.match_length - 3), t2.lookahead -= t2.match_length, t2.match_length <= t2.max_lazy_match && t2.lookahead >= 3) {
        t2.match_length--;
        do {
          t2.strstart++, t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[t2.strstart + 3 - 1]) & t2.hash_mask, n2 = t2.prev[t2.strstart & t2.w_mask] = t2.head[t2.ins_h], t2.head[t2.ins_h] = t2.strstart;
        } while (0 != --t2.match_length);
        t2.strstart++;
      } else t2.strstart += t2.match_length, t2.match_length = 0, t2.ins_h = t2.window[t2.strstart], t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[t2.strstart + 1]) & t2.hash_mask;
      else r2 = Ga._tr_tally(t2, 0, t2.window[t2.strstart]), t2.lookahead--, t2.strstart++;
      if (r2 && (es(t2, false), 0 === t2.strm.avail_out)) return 1;
    }
    return t2.insert = t2.strstart < 2 ? t2.strstart : 2, 4 === e2 ? (es(t2, true), 0 === t2.strm.avail_out ? 3 : 4) : t2.last_lit && (es(t2, false), 0 === t2.strm.avail_out) ? 1 : 2;
  }
  function hs(t2, e2) {
    for (var n2, r2, i2; ; ) {
      if (t2.lookahead < 262) {
        if (as(t2), t2.lookahead < 262 && 0 === e2) return 1;
        if (0 === t2.lookahead) break;
      }
      if (n2 = 0, t2.lookahead >= 3 && (t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[t2.strstart + 3 - 1]) & t2.hash_mask, n2 = t2.prev[t2.strstart & t2.w_mask] = t2.head[t2.ins_h], t2.head[t2.ins_h] = t2.strstart), t2.prev_length = t2.match_length, t2.prev_match = t2.match_start, t2.match_length = 2, 0 !== n2 && t2.prev_length < t2.max_lazy_match && t2.strstart - n2 <= t2.w_size - 262 && (t2.match_length = os(t2, n2), t2.match_length <= 5 && (1 === t2.strategy || 3 === t2.match_length && t2.strstart - t2.match_start > 4096) && (t2.match_length = 2)), t2.prev_length >= 3 && t2.match_length <= t2.prev_length) {
        i2 = t2.strstart + t2.lookahead - 3, r2 = Ga._tr_tally(t2, t2.strstart - 1 - t2.prev_match, t2.prev_length - 3), t2.lookahead -= t2.prev_length - 1, t2.prev_length -= 2;
        do {
          ++t2.strstart <= i2 && (t2.ins_h = (t2.ins_h << t2.hash_shift ^ t2.window[t2.strstart + 3 - 1]) & t2.hash_mask, n2 = t2.prev[t2.strstart & t2.w_mask] = t2.head[t2.ins_h], t2.head[t2.ins_h] = t2.strstart);
        } while (0 != --t2.prev_length);
        if (t2.match_available = 0, t2.match_length = 2, t2.strstart++, r2 && (es(t2, false), 0 === t2.strm.avail_out)) return 1;
      } else if (t2.match_available) {
        if ((r2 = Ga._tr_tally(t2, 0, t2.window[t2.strstart - 1])) && es(t2, false), t2.strstart++, t2.lookahead--, 0 === t2.strm.avail_out) return 1;
      } else t2.match_available = 1, t2.strstart++, t2.lookahead--;
    }
    return t2.match_available && (r2 = Ga._tr_tally(t2, 0, t2.window[t2.strstart - 1]), t2.match_available = 0), t2.insert = t2.strstart < 2 ? t2.strstart : 2, 4 === e2 ? (es(t2, true), 0 === t2.strm.avail_out ? 3 : 4) : t2.last_lit && (es(t2, false), 0 === t2.strm.avail_out) ? 1 : 2;
  }
  function ls(t2, e2, n2, r2, i2) {
    this.good_length = t2, this.max_lazy = e2, this.nice_length = n2, this.max_chain = r2, this.func = i2;
  }
  function us() {
    this.strm = null, this.status = 0, this.pending_buf = null, this.pending_buf_size = 0, this.pending_out = 0, this.pending = 0, this.wrap = 0, this.gzhead = null, this.gzindex = 0, this.method = 8, this.last_flush = -1, this.w_size = 0, this.w_bits = 0, this.w_mask = 0, this.window = null, this.window_size = 0, this.prev = null, this.head = null, this.ins_h = 0, this.hash_size = 0, this.hash_bits = 0, this.hash_mask = 0, this.hash_shift = 0, this.block_start = 0, this.match_length = 0, this.prev_match = 0, this.match_available = 0, this.strstart = 0, this.match_start = 0, this.lookahead = 0, this.prev_length = 0, this.max_chain_length = 0, this.max_lazy_match = 0, this.level = 0, this.strategy = 0, this.good_match = 0, this.nice_match = 0, this.dyn_ltree = new da.Buf16(1146), this.dyn_dtree = new da.Buf16(122), this.bl_tree = new da.Buf16(78), $a(this.dyn_ltree), $a(this.dyn_dtree), $a(this.bl_tree), this.l_desc = null, this.d_desc = null, this.bl_desc = null, this.bl_count = new da.Buf16(16), this.heap = new da.Buf16(573), $a(this.heap), this.heap_len = 0, this.heap_max = 0, this.depth = new da.Buf16(573), $a(this.depth), this.l_buf = 0, this.lit_bufsize = 0, this.last_lit = 0, this.d_buf = 0, this.opt_len = 0, this.static_len = 0, this.matches = 0, this.insert = 0, this.bi_buf = 0, this.bi_valid = 0;
  }
  function cs(t2) {
    var e2;
    return t2 && t2.state ? (t2.total_in = t2.total_out = 0, t2.data_type = 2, (e2 = t2.state).pending = 0, e2.pending_out = 0, e2.wrap < 0 && (e2.wrap = -e2.wrap), e2.status = e2.wrap ? 42 : 113, t2.adler = 2 === e2.wrap ? 0 : 1, e2.last_flush = 0, Ga._tr_init(e2), 0) : Ja(t2, -2);
  }
  function ds(t2) {
    var e2, n2 = cs(t2);
    return 0 === n2 && ((e2 = t2.state).window_size = 2 * e2.w_size, $a(e2.head), e2.max_lazy_match = Xa[e2.level].max_lazy, e2.good_match = Xa[e2.level].good_length, e2.nice_match = Xa[e2.level].nice_length, e2.max_chain_length = Xa[e2.level].max_chain, e2.strstart = 0, e2.block_start = 0, e2.lookahead = 0, e2.insert = 0, e2.match_length = e2.prev_length = 2, e2.match_available = 0, e2.ins_h = 0), n2;
  }
  function fs(t2, e2, n2, r2, i2, o2) {
    if (!t2) return -2;
    var a2 = 1;
    if (-1 === e2 && (e2 = 6), r2 < 0 ? (a2 = 0, r2 = -r2) : r2 > 15 && (a2 = 2, r2 -= 16), i2 < 1 || i2 > 9 || 8 !== n2 || r2 < 8 || r2 > 15 || e2 < 0 || e2 > 9 || o2 < 0 || o2 > 4) return Ja(t2, -2);
    8 === r2 && (r2 = 9);
    var s2 = new us();
    return t2.state = s2, s2.strm = t2, s2.wrap = a2, s2.gzhead = null, s2.w_bits = r2, s2.w_size = 1 << s2.w_bits, s2.w_mask = s2.w_size - 1, s2.hash_bits = i2 + 7, s2.hash_size = 1 << s2.hash_bits, s2.hash_mask = s2.hash_size - 1, s2.hash_shift = ~~((s2.hash_bits + 3 - 1) / 3), s2.window = new da.Buf8(2 * s2.w_size), s2.head = new da.Buf16(s2.hash_size), s2.prev = new da.Buf16(s2.w_size), s2.lit_bufsize = 1 << i2 + 6, s2.pending_buf_size = 4 * s2.lit_bufsize, s2.pending_buf = new da.Buf8(s2.pending_buf_size), s2.d_buf = 1 * s2.lit_bufsize, s2.l_buf = 3 * s2.lit_bufsize, s2.level = e2, s2.strategy = o2, s2.method = n2, ds(t2);
  }
  Xa = [new ls(0, 0, 0, 0, (function(t2, e2) {
    var n2 = 65535;
    for (n2 > t2.pending_buf_size - 5 && (n2 = t2.pending_buf_size - 5); ; ) {
      if (t2.lookahead <= 1) {
        if (as(t2), 0 === t2.lookahead && 0 === e2) return 1;
        if (0 === t2.lookahead) break;
      }
      t2.strstart += t2.lookahead, t2.lookahead = 0;
      var r2 = t2.block_start + n2;
      if ((0 === t2.strstart || t2.strstart >= r2) && (t2.lookahead = t2.strstart - r2, t2.strstart = r2, es(t2, false), 0 === t2.strm.avail_out)) return 1;
      if (t2.strstart - t2.block_start >= t2.w_size - 262 && (es(t2, false), 0 === t2.strm.avail_out)) return 1;
    }
    return t2.insert = 0, 4 === e2 ? (es(t2, true), 0 === t2.strm.avail_out ? 3 : 4) : (t2.strstart > t2.block_start && (es(t2, false), t2.strm.avail_out), 1);
  })), new ls(4, 4, 8, 4, ss), new ls(4, 5, 16, 8, ss), new ls(4, 6, 32, 32, ss), new ls(4, 4, 16, 16, hs), new ls(8, 16, 32, 32, hs), new ls(8, 16, 128, 128, hs), new ls(8, 32, 128, 256, hs), new ls(32, 128, 258, 1024, hs), new ls(32, 258, 258, 4096, hs)];
  var ps = { deflateInit: function(t2, e2) {
    return fs(t2, e2, 8, 15, 8, 0);
  }, deflateInit2: fs, deflateReset: ds, deflateResetKeep: cs, deflateSetHeader: function(t2, e2) {
    return t2 && t2.state ? 2 !== t2.state.wrap ? -2 : (t2.state.gzhead = e2, 0) : -2;
  }, deflate: function(t2, e2) {
    var n2, r2, i2, o2;
    if (!t2 || !t2.state || e2 > 5 || e2 < 0) return t2 ? Ja(t2, -2) : -2;
    if (r2 = t2.state, !t2.output || !t2.input && 0 !== t2.avail_in || 666 === r2.status && 4 !== e2) return Ja(t2, 0 === t2.avail_out ? -5 : -2);
    if (r2.strm = t2, n2 = r2.last_flush, r2.last_flush = e2, 42 === r2.status) if (2 === r2.wrap) t2.adler = 0, ns(r2, 31), ns(r2, 139), ns(r2, 8), r2.gzhead ? (ns(r2, (r2.gzhead.text ? 1 : 0) + (r2.gzhead.hcrc ? 2 : 0) + (r2.gzhead.extra ? 4 : 0) + (r2.gzhead.name ? 8 : 0) + (r2.gzhead.comment ? 16 : 0)), ns(r2, 255 & r2.gzhead.time), ns(r2, r2.gzhead.time >> 8 & 255), ns(r2, r2.gzhead.time >> 16 & 255), ns(r2, r2.gzhead.time >> 24 & 255), ns(r2, 9 === r2.level ? 2 : r2.strategy >= 2 || r2.level < 2 ? 4 : 0), ns(r2, 255 & r2.gzhead.os), r2.gzhead.extra && r2.gzhead.extra.length && (ns(r2, 255 & r2.gzhead.extra.length), ns(r2, r2.gzhead.extra.length >> 8 & 255)), r2.gzhead.hcrc && (t2.adler = Za(t2.adler, r2.pending_buf, r2.pending, 0)), r2.gzindex = 0, r2.status = 69) : (ns(r2, 0), ns(r2, 0), ns(r2, 0), ns(r2, 0), ns(r2, 0), ns(r2, 9 === r2.level ? 2 : r2.strategy >= 2 || r2.level < 2 ? 4 : 0), ns(r2, 3), r2.status = 113);
    else {
      var a2 = 8 + (r2.w_bits - 8 << 4) << 8;
      a2 |= (r2.strategy >= 2 || r2.level < 2 ? 0 : r2.level < 6 ? 1 : 6 === r2.level ? 2 : 3) << 6, 0 !== r2.strstart && (a2 |= 32), a2 += 31 - a2 % 31, r2.status = 113, rs(r2, a2), 0 !== r2.strstart && (rs(r2, t2.adler >>> 16), rs(r2, 65535 & t2.adler)), t2.adler = 1;
    }
    if (69 === r2.status) if (r2.gzhead.extra) {
      for (i2 = r2.pending; r2.gzindex < (65535 & r2.gzhead.extra.length) && (r2.pending !== r2.pending_buf_size || (r2.gzhead.hcrc && r2.pending > i2 && (t2.adler = Za(t2.adler, r2.pending_buf, r2.pending - i2, i2)), ts(t2), i2 = r2.pending, r2.pending !== r2.pending_buf_size)); ) ns(r2, 255 & r2.gzhead.extra[r2.gzindex]), r2.gzindex++;
      r2.gzhead.hcrc && r2.pending > i2 && (t2.adler = Za(t2.adler, r2.pending_buf, r2.pending - i2, i2)), r2.gzindex === r2.gzhead.extra.length && (r2.gzindex = 0, r2.status = 73);
    } else r2.status = 73;
    if (73 === r2.status) if (r2.gzhead.name) {
      i2 = r2.pending;
      do {
        if (r2.pending === r2.pending_buf_size && (r2.gzhead.hcrc && r2.pending > i2 && (t2.adler = Za(t2.adler, r2.pending_buf, r2.pending - i2, i2)), ts(t2), i2 = r2.pending, r2.pending === r2.pending_buf_size)) {
          o2 = 1;
          break;
        }
        o2 = r2.gzindex < r2.gzhead.name.length ? 255 & r2.gzhead.name.charCodeAt(r2.gzindex++) : 0, ns(r2, o2);
      } while (0 !== o2);
      r2.gzhead.hcrc && r2.pending > i2 && (t2.adler = Za(t2.adler, r2.pending_buf, r2.pending - i2, i2)), 0 === o2 && (r2.gzindex = 0, r2.status = 91);
    } else r2.status = 91;
    if (91 === r2.status) if (r2.gzhead.comment) {
      i2 = r2.pending;
      do {
        if (r2.pending === r2.pending_buf_size && (r2.gzhead.hcrc && r2.pending > i2 && (t2.adler = Za(t2.adler, r2.pending_buf, r2.pending - i2, i2)), ts(t2), i2 = r2.pending, r2.pending === r2.pending_buf_size)) {
          o2 = 1;
          break;
        }
        o2 = r2.gzindex < r2.gzhead.comment.length ? 255 & r2.gzhead.comment.charCodeAt(r2.gzindex++) : 0, ns(r2, o2);
      } while (0 !== o2);
      r2.gzhead.hcrc && r2.pending > i2 && (t2.adler = Za(t2.adler, r2.pending_buf, r2.pending - i2, i2)), 0 === o2 && (r2.status = 103);
    } else r2.status = 103;
    if (103 === r2.status && (r2.gzhead.hcrc ? (r2.pending + 2 > r2.pending_buf_size && ts(t2), r2.pending + 2 <= r2.pending_buf_size && (ns(r2, 255 & t2.adler), ns(r2, t2.adler >> 8 & 255), t2.adler = 0, r2.status = 113)) : r2.status = 113), 0 !== r2.pending) {
      if (ts(t2), 0 === t2.avail_out) return r2.last_flush = -1, 0;
    } else if (0 === t2.avail_in && Qa(e2) <= Qa(n2) && 4 !== e2) return Ja(t2, -5);
    if (666 === r2.status && 0 !== t2.avail_in) return Ja(t2, -5);
    if (0 !== t2.avail_in || 0 !== r2.lookahead || 0 !== e2 && 666 !== r2.status) {
      var s2 = 2 === r2.strategy ? (function(t3, e3) {
        for (var n3; ; ) {
          if (0 === t3.lookahead && (as(t3), 0 === t3.lookahead)) {
            if (0 === e3) return 1;
            break;
          }
          if (t3.match_length = 0, n3 = Ga._tr_tally(t3, 0, t3.window[t3.strstart]), t3.lookahead--, t3.strstart++, n3 && (es(t3, false), 0 === t3.strm.avail_out)) return 1;
        }
        return t3.insert = 0, 4 === e3 ? (es(t3, true), 0 === t3.strm.avail_out ? 3 : 4) : t3.last_lit && (es(t3, false), 0 === t3.strm.avail_out) ? 1 : 2;
      })(r2, e2) : 3 === r2.strategy ? (function(t3, e3) {
        for (var n3, r3, i3, o3, a3 = t3.window; ; ) {
          if (t3.lookahead <= 258) {
            if (as(t3), t3.lookahead <= 258 && 0 === e3) return 1;
            if (0 === t3.lookahead) break;
          }
          if (t3.match_length = 0, t3.lookahead >= 3 && t3.strstart > 0 && (r3 = a3[i3 = t3.strstart - 1]) === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3]) {
            o3 = t3.strstart + 258;
            do {
            } while (r3 === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3] && r3 === a3[++i3] && i3 < o3);
            t3.match_length = 258 - (o3 - i3), t3.match_length > t3.lookahead && (t3.match_length = t3.lookahead);
          }
          if (t3.match_length >= 3 ? (n3 = Ga._tr_tally(t3, 1, t3.match_length - 3), t3.lookahead -= t3.match_length, t3.strstart += t3.match_length, t3.match_length = 0) : (n3 = Ga._tr_tally(t3, 0, t3.window[t3.strstart]), t3.lookahead--, t3.strstart++), n3 && (es(t3, false), 0 === t3.strm.avail_out)) return 1;
        }
        return t3.insert = 0, 4 === e3 ? (es(t3, true), 0 === t3.strm.avail_out ? 3 : 4) : t3.last_lit && (es(t3, false), 0 === t3.strm.avail_out) ? 1 : 2;
      })(r2, e2) : Xa[r2.level].func(r2, e2);
      if (3 !== s2 && 4 !== s2 || (r2.status = 666), 1 === s2 || 3 === s2) return 0 === t2.avail_out && (r2.last_flush = -1), 0;
      if (2 === s2 && (1 === e2 ? Ga._tr_align(r2) : 5 !== e2 && (Ga._tr_stored_block(r2, 0, 0, false), 3 === e2 && ($a(r2.head), 0 === r2.lookahead && (r2.strstart = 0, r2.block_start = 0, r2.insert = 0))), ts(t2), 0 === t2.avail_out)) return r2.last_flush = -1, 0;
    }
    return 4 !== e2 ? 0 : r2.wrap <= 0 ? 1 : (2 === r2.wrap ? (ns(r2, 255 & t2.adler), ns(r2, t2.adler >> 8 & 255), ns(r2, t2.adler >> 16 & 255), ns(r2, t2.adler >> 24 & 255), ns(r2, 255 & t2.total_in), ns(r2, t2.total_in >> 8 & 255), ns(r2, t2.total_in >> 16 & 255), ns(r2, t2.total_in >> 24 & 255)) : (rs(r2, t2.adler >>> 16), rs(r2, 65535 & t2.adler)), ts(t2), r2.wrap > 0 && (r2.wrap = -r2.wrap), 0 !== r2.pending ? 0 : 1);
  }, deflateEnd: function(t2) {
    var e2;
    return t2 && t2.state ? 42 !== (e2 = t2.state.status) && 69 !== e2 && 73 !== e2 && 91 !== e2 && 103 !== e2 && 113 !== e2 && 666 !== e2 ? Ja(t2, -2) : (t2.state = null, 113 === e2 ? Ja(t2, -3) : 0) : -2;
  }, deflateSetDictionary: function(t2, e2) {
    var n2, r2, i2, o2, a2, s2, h2, l2, u2 = e2.length;
    if (!t2 || !t2.state) return -2;
    if (2 === (o2 = (n2 = t2.state).wrap) || 1 === o2 && 42 !== n2.status || n2.lookahead) return -2;
    for (1 === o2 && (t2.adler = Ha(t2.adler, e2, u2, 0)), n2.wrap = 0, u2 >= n2.w_size && (0 === o2 && ($a(n2.head), n2.strstart = 0, n2.block_start = 0, n2.insert = 0), l2 = new da.Buf8(n2.w_size), da.arraySet(l2, e2, u2 - n2.w_size, n2.w_size, 0), e2 = l2, u2 = n2.w_size), a2 = t2.avail_in, s2 = t2.next_in, h2 = t2.input, t2.avail_in = u2, t2.next_in = 0, t2.input = e2, as(n2); n2.lookahead >= 3; ) {
      r2 = n2.strstart, i2 = n2.lookahead - 2;
      do {
        n2.ins_h = (n2.ins_h << n2.hash_shift ^ n2.window[r2 + 3 - 1]) & n2.hash_mask, n2.prev[r2 & n2.w_mask] = n2.head[n2.ins_h], n2.head[n2.ins_h] = r2, r2++;
      } while (--i2);
      n2.strstart = r2, n2.lookahead = 2, as(n2);
    }
    return n2.strstart += n2.lookahead, n2.block_start = n2.strstart, n2.insert = n2.lookahead, n2.lookahead = 0, n2.match_length = n2.prev_length = 2, n2.match_available = 0, t2.next_in = s2, t2.input = h2, t2.avail_in = a2, n2.wrap = o2, 0;
  }, deflateInfo: "pako deflate (from Nodeca project)" };
  var gs = true;
  var vs = true;
  try {
    String.fromCharCode.apply(null, [0]);
  } catch (t2) {
    gs = false;
  }
  try {
    String.fromCharCode.apply(null, new Uint8Array(1));
  } catch (t2) {
    vs = false;
  }
  for (ys = new da.Buf8(256), ms = 0; ms < 256; ms++) ys[ms] = ms >= 252 ? 6 : ms >= 248 ? 5 : ms >= 240 ? 4 : ms >= 224 ? 3 : ms >= 192 ? 2 : 1;
  var ys;
  var ms;
  ys[254] = ys[254] = 1;
  function bs(t2, e2) {
    if (e2 < 65534 && (t2.subarray && vs || !t2.subarray && gs)) return String.fromCharCode.apply(null, da.shrinkBuf(t2, e2));
    for (var n2 = "", r2 = 0; r2 < e2; r2++) n2 += String.fromCharCode(t2[r2]);
    return n2;
  }
  var ws = function(t2) {
    var e2, n2, r2, i2, o2, a2 = t2.length, s2 = 0;
    for (i2 = 0; i2 < a2; i2++) 55296 == (64512 & (n2 = t2.charCodeAt(i2))) && i2 + 1 < a2 && 56320 == (64512 & (r2 = t2.charCodeAt(i2 + 1))) && (n2 = 65536 + (n2 - 55296 << 10) + (r2 - 56320), i2++), s2 += n2 < 128 ? 1 : n2 < 2048 ? 2 : n2 < 65536 ? 3 : 4;
    for (e2 = new da.Buf8(s2), o2 = 0, i2 = 0; o2 < s2; i2++) 55296 == (64512 & (n2 = t2.charCodeAt(i2))) && i2 + 1 < a2 && 56320 == (64512 & (r2 = t2.charCodeAt(i2 + 1))) && (n2 = 65536 + (n2 - 55296 << 10) + (r2 - 56320), i2++), n2 < 128 ? e2[o2++] = n2 : n2 < 2048 ? (e2[o2++] = 192 | n2 >>> 6, e2[o2++] = 128 | 63 & n2) : n2 < 65536 ? (e2[o2++] = 224 | n2 >>> 12, e2[o2++] = 128 | n2 >>> 6 & 63, e2[o2++] = 128 | 63 & n2) : (e2[o2++] = 240 | n2 >>> 18, e2[o2++] = 128 | n2 >>> 12 & 63, e2[o2++] = 128 | n2 >>> 6 & 63, e2[o2++] = 128 | 63 & n2);
    return e2;
  };
  var xs = function(t2) {
    return bs(t2, t2.length);
  };
  var ks = function(t2) {
    for (var e2 = new da.Buf8(t2.length), n2 = 0, r2 = e2.length; n2 < r2; n2++) e2[n2] = t2.charCodeAt(n2);
    return e2;
  };
  var Ss = function(t2, e2) {
    var n2, r2, i2, o2, a2 = e2 || t2.length, s2 = new Array(2 * a2);
    for (r2 = 0, n2 = 0; n2 < a2; ) if ((i2 = t2[n2++]) < 128) s2[r2++] = i2;
    else if ((o2 = ys[i2]) > 4) s2[r2++] = 65533, n2 += o2 - 1;
    else {
      for (i2 &= 2 === o2 ? 31 : 3 === o2 ? 15 : 7; o2 > 1 && n2 < a2; ) i2 = i2 << 6 | 63 & t2[n2++], o2--;
      o2 > 1 ? s2[r2++] = 65533 : i2 < 65536 ? s2[r2++] = i2 : (i2 -= 65536, s2[r2++] = 55296 | i2 >> 10 & 1023, s2[r2++] = 56320 | 1023 & i2);
    }
    return bs(s2, r2);
  };
  var Fs = function(t2, e2) {
    var n2;
    for ((e2 = e2 || t2.length) > t2.length && (e2 = t2.length), n2 = e2 - 1; n2 >= 0 && 128 == (192 & t2[n2]); ) n2--;
    return n2 < 0 || 0 === n2 ? e2 : n2 + ys[t2[n2]] > e2 ? n2 : e2;
  };
  var Cs = function() {
    this.input = null, this.next_in = 0, this.avail_in = 0, this.total_in = 0, this.output = null, this.next_out = 0, this.avail_out = 0, this.total_out = 0, this.msg = "", this.state = null, this.data_type = 2, this.adler = 0;
  };
  var As = Object.prototype.toString;
  function zs(t2) {
    if (!(this instanceof zs)) return new zs(t2);
    this.options = da.assign({ level: -1, method: 8, chunkSize: 16384, windowBits: 15, memLevel: 8, strategy: 0, to: "" }, t2 || {});
    var e2 = this.options;
    e2.raw && e2.windowBits > 0 ? e2.windowBits = -e2.windowBits : e2.gzip && e2.windowBits > 0 && e2.windowBits < 16 && (e2.windowBits += 16), this.err = 0, this.msg = "", this.ended = false, this.chunks = [], this.strm = new Cs(), this.strm.avail_out = 0;
    var n2 = ps.deflateInit2(this.strm, e2.level, e2.method, e2.windowBits, e2.memLevel, e2.strategy);
    if (0 !== n2) throw new Error(Ya[n2]);
    if (e2.header && ps.deflateSetHeader(this.strm, e2.header), e2.dictionary) {
      var r2;
      if (r2 = "string" == typeof e2.dictionary ? ws(e2.dictionary) : "[object ArrayBuffer]" === As.call(e2.dictionary) ? new Uint8Array(e2.dictionary) : e2.dictionary, 0 !== (n2 = ps.deflateSetDictionary(this.strm, r2))) throw new Error(Ya[n2]);
      this._dict_set = true;
    }
  }
  function Ts(t2, e2) {
    var n2 = new zs(e2);
    if (n2.push(t2, true), n2.err) throw n2.msg || Ya[n2.err];
    return n2.result;
  }
  zs.prototype.push = function(t2, e2) {
    var n2, r2, i2 = this.strm, o2 = this.options.chunkSize;
    if (this.ended) return false;
    r2 = e2 === ~~e2 ? e2 : true === e2 ? 4 : 0, "string" == typeof t2 ? i2.input = ws(t2) : "[object ArrayBuffer]" === As.call(t2) ? i2.input = new Uint8Array(t2) : i2.input = t2, i2.next_in = 0, i2.avail_in = i2.input.length;
    do {
      if (0 === i2.avail_out && (i2.output = new da.Buf8(o2), i2.next_out = 0, i2.avail_out = o2), 1 !== (n2 = ps.deflate(i2, r2)) && 0 !== n2) return this.onEnd(n2), this.ended = true, false;
      0 !== i2.avail_out && (0 !== i2.avail_in || 4 !== r2 && 2 !== r2) || ("string" === this.options.to ? this.onData(xs(da.shrinkBuf(i2.output, i2.next_out))) : this.onData(da.shrinkBuf(i2.output, i2.next_out)));
    } while ((i2.avail_in > 0 || 0 === i2.avail_out) && 1 !== n2);
    return 4 === r2 ? (n2 = ps.deflateEnd(this.strm), this.onEnd(n2), this.ended = true, 0 === n2) : 2 !== r2 || (this.onEnd(0), i2.avail_out = 0, true);
  }, zs.prototype.onData = function(t2) {
    this.chunks.push(t2);
  }, zs.prototype.onEnd = function(t2) {
    0 === t2 && ("string" === this.options.to ? this.result = this.chunks.join("") : this.result = da.flattenChunks(this.chunks)), this.chunks = [], this.err = t2, this.msg = this.strm.msg;
  };
  var Os = { Deflate: zs, deflate: Ts, deflateRaw: function(t2, e2) {
    return (e2 = e2 || {}).raw = true, Ts(t2, e2);
  }, gzip: function(t2, e2) {
    return (e2 = e2 || {}).gzip = true, Ts(t2, e2);
  } };
  var Rs = function(t2, e2) {
    var n2, r2, i2, o2, a2, s2, h2, l2, u2, c2, d2, f2, p2, g2, v2, y2, m2, b2, w2, x2, k, S2, F2, C2, A;
    n2 = t2.state, r2 = t2.next_in, C2 = t2.input, i2 = r2 + (t2.avail_in - 5), o2 = t2.next_out, A = t2.output, a2 = o2 - (e2 - t2.avail_out), s2 = o2 + (t2.avail_out - 257), h2 = n2.dmax, l2 = n2.wsize, u2 = n2.whave, c2 = n2.wnext, d2 = n2.window, f2 = n2.hold, p2 = n2.bits, g2 = n2.lencode, v2 = n2.distcode, y2 = (1 << n2.lenbits) - 1, m2 = (1 << n2.distbits) - 1;
    t: do {
      p2 < 15 && (f2 += C2[r2++] << p2, p2 += 8, f2 += C2[r2++] << p2, p2 += 8), b2 = g2[f2 & y2];
      e: for (; ; ) {
        if (f2 >>>= w2 = b2 >>> 24, p2 -= w2, 0 === (w2 = b2 >>> 16 & 255)) A[o2++] = 65535 & b2;
        else {
          if (!(16 & w2)) {
            if (0 == (64 & w2)) {
              b2 = g2[(65535 & b2) + (f2 & (1 << w2) - 1)];
              continue e;
            }
            if (32 & w2) {
              n2.mode = 12;
              break t;
            }
            t2.msg = "invalid literal/length code", n2.mode = 30;
            break t;
          }
          x2 = 65535 & b2, (w2 &= 15) && (p2 < w2 && (f2 += C2[r2++] << p2, p2 += 8), x2 += f2 & (1 << w2) - 1, f2 >>>= w2, p2 -= w2), p2 < 15 && (f2 += C2[r2++] << p2, p2 += 8, f2 += C2[r2++] << p2, p2 += 8), b2 = v2[f2 & m2];
          n: for (; ; ) {
            if (f2 >>>= w2 = b2 >>> 24, p2 -= w2, !(16 & (w2 = b2 >>> 16 & 255))) {
              if (0 == (64 & w2)) {
                b2 = v2[(65535 & b2) + (f2 & (1 << w2) - 1)];
                continue n;
              }
              t2.msg = "invalid distance code", n2.mode = 30;
              break t;
            }
            if (k = 65535 & b2, p2 < (w2 &= 15) && (f2 += C2[r2++] << p2, (p2 += 8) < w2 && (f2 += C2[r2++] << p2, p2 += 8)), (k += f2 & (1 << w2) - 1) > h2) {
              t2.msg = "invalid distance too far back", n2.mode = 30;
              break t;
            }
            if (f2 >>>= w2, p2 -= w2, k > (w2 = o2 - a2)) {
              if ((w2 = k - w2) > u2 && n2.sane) {
                t2.msg = "invalid distance too far back", n2.mode = 30;
                break t;
              }
              if (S2 = 0, F2 = d2, 0 === c2) {
                if (S2 += l2 - w2, w2 < x2) {
                  x2 -= w2;
                  do {
                    A[o2++] = d2[S2++];
                  } while (--w2);
                  S2 = o2 - k, F2 = A;
                }
              } else if (c2 < w2) {
                if (S2 += l2 + c2 - w2, (w2 -= c2) < x2) {
                  x2 -= w2;
                  do {
                    A[o2++] = d2[S2++];
                  } while (--w2);
                  if (S2 = 0, c2 < x2) {
                    x2 -= w2 = c2;
                    do {
                      A[o2++] = d2[S2++];
                    } while (--w2);
                    S2 = o2 - k, F2 = A;
                  }
                }
              } else if (S2 += c2 - w2, w2 < x2) {
                x2 -= w2;
                do {
                  A[o2++] = d2[S2++];
                } while (--w2);
                S2 = o2 - k, F2 = A;
              }
              for (; x2 > 2; ) A[o2++] = F2[S2++], A[o2++] = F2[S2++], A[o2++] = F2[S2++], x2 -= 3;
              x2 && (A[o2++] = F2[S2++], x2 > 1 && (A[o2++] = F2[S2++]));
            } else {
              S2 = o2 - k;
              do {
                A[o2++] = A[S2++], A[o2++] = A[S2++], A[o2++] = A[S2++], x2 -= 3;
              } while (x2 > 2);
              x2 && (A[o2++] = A[S2++], x2 > 1 && (A[o2++] = A[S2++]));
            }
            break;
          }
        }
        break;
      }
    } while (r2 < i2 && o2 < s2);
    r2 -= x2 = p2 >> 3, f2 &= (1 << (p2 -= x2 << 3)) - 1, t2.next_in = r2, t2.next_out = o2, t2.avail_in = r2 < i2 ? i2 - r2 + 5 : 5 - (r2 - i2), t2.avail_out = o2 < s2 ? s2 - o2 + 257 : 257 - (o2 - s2), n2.hold = f2, n2.bits = p2;
  };
  var Bs = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258, 0, 0];
  var Ns = [16, 16, 16, 16, 16, 16, 16, 16, 17, 17, 17, 17, 18, 18, 18, 18, 19, 19, 19, 19, 20, 20, 20, 20, 21, 21, 21, 21, 16, 72, 78];
  var Ps = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577, 0, 0];
  var Ds = [16, 16, 16, 16, 17, 17, 18, 18, 19, 19, 20, 20, 21, 21, 22, 22, 23, 23, 24, 24, 25, 25, 26, 26, 27, 27, 28, 28, 29, 29, 64, 64];
  var js = function(t2, e2, n2, r2, i2, o2, a2, s2) {
    var h2, l2, u2, c2, d2, f2, p2, g2, v2, y2 = s2.bits, m2 = 0, b2 = 0, w2 = 0, x2 = 0, k = 0, S2 = 0, F2 = 0, C2 = 0, A = 0, z2 = 0, T2 = null, O2 = 0, R2 = new da.Buf16(16), B2 = new da.Buf16(16), N2 = null, P2 = 0;
    for (m2 = 0; m2 <= 15; m2++) R2[m2] = 0;
    for (b2 = 0; b2 < r2; b2++) R2[e2[n2 + b2]]++;
    for (k = y2, x2 = 15; x2 >= 1 && 0 === R2[x2]; x2--) ;
    if (k > x2 && (k = x2), 0 === x2) return i2[o2++] = 20971520, i2[o2++] = 20971520, s2.bits = 1, 0;
    for (w2 = 1; w2 < x2 && 0 === R2[w2]; w2++) ;
    for (k < w2 && (k = w2), C2 = 1, m2 = 1; m2 <= 15; m2++) if (C2 <<= 1, (C2 -= R2[m2]) < 0) return -1;
    if (C2 > 0 && (0 === t2 || 1 !== x2)) return -1;
    for (B2[1] = 0, m2 = 1; m2 < 15; m2++) B2[m2 + 1] = B2[m2] + R2[m2];
    for (b2 = 0; b2 < r2; b2++) 0 !== e2[n2 + b2] && (a2[B2[e2[n2 + b2]]++] = b2);
    if (0 === t2 ? (T2 = N2 = a2, f2 = 19) : 1 === t2 ? (T2 = Bs, O2 -= 257, N2 = Ns, P2 -= 257, f2 = 256) : (T2 = Ps, N2 = Ds, f2 = -1), z2 = 0, b2 = 0, m2 = w2, d2 = o2, S2 = k, F2 = 0, u2 = -1, c2 = (A = 1 << k) - 1, 1 === t2 && A > 852 || 2 === t2 && A > 592) return 1;
    for (; ; ) {
      p2 = m2 - F2, a2[b2] < f2 ? (g2 = 0, v2 = a2[b2]) : a2[b2] > f2 ? (g2 = N2[P2 + a2[b2]], v2 = T2[O2 + a2[b2]]) : (g2 = 96, v2 = 0), h2 = 1 << m2 - F2, w2 = l2 = 1 << S2;
      do {
        i2[d2 + (z2 >> F2) + (l2 -= h2)] = p2 << 24 | g2 << 16 | v2 | 0;
      } while (0 !== l2);
      for (h2 = 1 << m2 - 1; z2 & h2; ) h2 >>= 1;
      if (0 !== h2 ? (z2 &= h2 - 1, z2 += h2) : z2 = 0, b2++, 0 == --R2[m2]) {
        if (m2 === x2) break;
        m2 = e2[n2 + a2[b2]];
      }
      if (m2 > k && (z2 & c2) !== u2) {
        for (0 === F2 && (F2 = k), d2 += w2, C2 = 1 << (S2 = m2 - F2); S2 + F2 < x2 && !((C2 -= R2[S2 + F2]) <= 0); ) S2++, C2 <<= 1;
        if (A += 1 << S2, 1 === t2 && A > 852 || 2 === t2 && A > 592) return 1;
        i2[u2 = z2 & c2] = k << 24 | S2 << 16 | d2 - o2 | 0;
      }
    }
    return 0 !== z2 && (i2[d2 + z2] = m2 - F2 << 24 | 64 << 16 | 0), s2.bits = k, 0;
  };
  function Es(t2) {
    return (t2 >>> 24 & 255) + (t2 >>> 8 & 65280) + ((65280 & t2) << 8) + ((255 & t2) << 24);
  }
  function Is() {
    this.mode = 0, this.last = false, this.wrap = 0, this.havedict = false, this.flags = 0, this.dmax = 0, this.check = 0, this.total = 0, this.head = null, this.wbits = 0, this.wsize = 0, this.whave = 0, this.wnext = 0, this.window = null, this.hold = 0, this.bits = 0, this.length = 0, this.offset = 0, this.extra = 0, this.lencode = null, this.distcode = null, this.lenbits = 0, this.distbits = 0, this.ncode = 0, this.nlen = 0, this.ndist = 0, this.have = 0, this.next = null, this.lens = new da.Buf16(320), this.work = new da.Buf16(288), this.lendyn = null, this.distdyn = null, this.sane = 0, this.back = 0, this.was = 0;
  }
  function Ms(t2) {
    var e2;
    return t2 && t2.state ? (e2 = t2.state, t2.total_in = t2.total_out = e2.total = 0, t2.msg = "", e2.wrap && (t2.adler = 1 & e2.wrap), e2.mode = 1, e2.last = 0, e2.havedict = 0, e2.dmax = 32768, e2.head = null, e2.hold = 0, e2.bits = 0, e2.lencode = e2.lendyn = new da.Buf32(852), e2.distcode = e2.distdyn = new da.Buf32(592), e2.sane = 1, e2.back = -1, 0) : -2;
  }
  function Us(t2) {
    var e2;
    return t2 && t2.state ? ((e2 = t2.state).wsize = 0, e2.whave = 0, e2.wnext = 0, Ms(t2)) : -2;
  }
  function Vs(t2, e2) {
    var n2, r2;
    return t2 && t2.state ? (r2 = t2.state, e2 < 0 ? (n2 = 0, e2 = -e2) : (n2 = 1 + (e2 >> 4), e2 < 48 && (e2 &= 15)), e2 && (e2 < 8 || e2 > 15) ? -2 : (null !== r2.window && r2.wbits !== e2 && (r2.window = null), r2.wrap = n2, r2.wbits = e2, Us(t2))) : -2;
  }
  function Ws(t2, e2) {
    var n2, r2;
    return t2 ? (r2 = new Is(), t2.state = r2, r2.window = null, 0 !== (n2 = Vs(t2, e2)) && (t2.state = null), n2) : -2;
  }
  var qs;
  var Ks;
  var Ls = true;
  function Gs(t2) {
    if (Ls) {
      var e2;
      for (qs = new da.Buf32(512), Ks = new da.Buf32(32), e2 = 0; e2 < 144; ) t2.lens[e2++] = 8;
      for (; e2 < 256; ) t2.lens[e2++] = 9;
      for (; e2 < 280; ) t2.lens[e2++] = 7;
      for (; e2 < 288; ) t2.lens[e2++] = 8;
      for (js(1, t2.lens, 0, 288, qs, 0, t2.work, { bits: 9 }), e2 = 0; e2 < 32; ) t2.lens[e2++] = 5;
      js(2, t2.lens, 0, 32, Ks, 0, t2.work, { bits: 5 }), Ls = false;
    }
    t2.lencode = qs, t2.lenbits = 9, t2.distcode = Ks, t2.distbits = 5;
  }
  function Hs(t2, e2, n2, r2) {
    var i2, o2 = t2.state;
    return null === o2.window && (o2.wsize = 1 << o2.wbits, o2.wnext = 0, o2.whave = 0, o2.window = new da.Buf8(o2.wsize)), r2 >= o2.wsize ? (da.arraySet(o2.window, e2, n2 - o2.wsize, o2.wsize, 0), o2.wnext = 0, o2.whave = o2.wsize) : ((i2 = o2.wsize - o2.wnext) > r2 && (i2 = r2), da.arraySet(o2.window, e2, n2 - r2, i2, o2.wnext), (r2 -= i2) ? (da.arraySet(o2.window, e2, n2 - r2, r2, 0), o2.wnext = r2, o2.whave = o2.wsize) : (o2.wnext += i2, o2.wnext === o2.wsize && (o2.wnext = 0), o2.whave < o2.wsize && (o2.whave += i2))), 0;
  }
  var _s = { inflateReset: Us, inflateReset2: Vs, inflateResetKeep: Ms, inflateInit: function(t2) {
    return Ws(t2, 15);
  }, inflateInit2: Ws, inflate: function(t2, e2) {
    var n2, r2, i2, o2, a2, s2, h2, l2, u2, c2, d2, f2, p2, g2, v2, y2, m2, b2, w2, x2, k, S2, F2, C2, A = 0, z2 = new da.Buf8(4), T2 = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
    if (!t2 || !t2.state || !t2.output || !t2.input && 0 !== t2.avail_in) return -2;
    12 === (n2 = t2.state).mode && (n2.mode = 13), a2 = t2.next_out, i2 = t2.output, h2 = t2.avail_out, o2 = t2.next_in, r2 = t2.input, s2 = t2.avail_in, l2 = n2.hold, u2 = n2.bits, c2 = s2, d2 = h2, S2 = 0;
    t: for (; ; ) switch (n2.mode) {
      case 1:
        if (0 === n2.wrap) {
          n2.mode = 13;
          break;
        }
        for (; u2 < 16; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        if (2 & n2.wrap && 35615 === l2) {
          n2.check = 0, z2[0] = 255 & l2, z2[1] = l2 >>> 8 & 255, n2.check = Za(n2.check, z2, 2, 0), l2 = 0, u2 = 0, n2.mode = 2;
          break;
        }
        if (n2.flags = 0, n2.head && (n2.head.done = false), !(1 & n2.wrap) || (((255 & l2) << 8) + (l2 >> 8)) % 31) {
          t2.msg = "incorrect header check", n2.mode = 30;
          break;
        }
        if (8 != (15 & l2)) {
          t2.msg = "unknown compression method", n2.mode = 30;
          break;
        }
        if (u2 -= 4, k = 8 + (15 & (l2 >>>= 4)), 0 === n2.wbits) n2.wbits = k;
        else if (k > n2.wbits) {
          t2.msg = "invalid window size", n2.mode = 30;
          break;
        }
        n2.dmax = 1 << k, t2.adler = n2.check = 1, n2.mode = 512 & l2 ? 10 : 12, l2 = 0, u2 = 0;
        break;
      case 2:
        for (; u2 < 16; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        if (n2.flags = l2, 8 != (255 & n2.flags)) {
          t2.msg = "unknown compression method", n2.mode = 30;
          break;
        }
        if (57344 & n2.flags) {
          t2.msg = "unknown header flags set", n2.mode = 30;
          break;
        }
        n2.head && (n2.head.text = l2 >> 8 & 1), 512 & n2.flags && (z2[0] = 255 & l2, z2[1] = l2 >>> 8 & 255, n2.check = Za(n2.check, z2, 2, 0)), l2 = 0, u2 = 0, n2.mode = 3;
      case 3:
        for (; u2 < 32; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        n2.head && (n2.head.time = l2), 512 & n2.flags && (z2[0] = 255 & l2, z2[1] = l2 >>> 8 & 255, z2[2] = l2 >>> 16 & 255, z2[3] = l2 >>> 24 & 255, n2.check = Za(n2.check, z2, 4, 0)), l2 = 0, u2 = 0, n2.mode = 4;
      case 4:
        for (; u2 < 16; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        n2.head && (n2.head.xflags = 255 & l2, n2.head.os = l2 >> 8), 512 & n2.flags && (z2[0] = 255 & l2, z2[1] = l2 >>> 8 & 255, n2.check = Za(n2.check, z2, 2, 0)), l2 = 0, u2 = 0, n2.mode = 5;
      case 5:
        if (1024 & n2.flags) {
          for (; u2 < 16; ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          n2.length = l2, n2.head && (n2.head.extra_len = l2), 512 & n2.flags && (z2[0] = 255 & l2, z2[1] = l2 >>> 8 & 255, n2.check = Za(n2.check, z2, 2, 0)), l2 = 0, u2 = 0;
        } else n2.head && (n2.head.extra = null);
        n2.mode = 6;
      case 6:
        if (1024 & n2.flags && ((f2 = n2.length) > s2 && (f2 = s2), f2 && (n2.head && (k = n2.head.extra_len - n2.length, n2.head.extra || (n2.head.extra = new Array(n2.head.extra_len)), da.arraySet(n2.head.extra, r2, o2, f2, k)), 512 & n2.flags && (n2.check = Za(n2.check, r2, f2, o2)), s2 -= f2, o2 += f2, n2.length -= f2), n2.length)) break t;
        n2.length = 0, n2.mode = 7;
      case 7:
        if (2048 & n2.flags) {
          if (0 === s2) break t;
          f2 = 0;
          do {
            k = r2[o2 + f2++], n2.head && k && n2.length < 65536 && (n2.head.name += String.fromCharCode(k));
          } while (k && f2 < s2);
          if (512 & n2.flags && (n2.check = Za(n2.check, r2, f2, o2)), s2 -= f2, o2 += f2, k) break t;
        } else n2.head && (n2.head.name = null);
        n2.length = 0, n2.mode = 8;
      case 8:
        if (4096 & n2.flags) {
          if (0 === s2) break t;
          f2 = 0;
          do {
            k = r2[o2 + f2++], n2.head && k && n2.length < 65536 && (n2.head.comment += String.fromCharCode(k));
          } while (k && f2 < s2);
          if (512 & n2.flags && (n2.check = Za(n2.check, r2, f2, o2)), s2 -= f2, o2 += f2, k) break t;
        } else n2.head && (n2.head.comment = null);
        n2.mode = 9;
      case 9:
        if (512 & n2.flags) {
          for (; u2 < 16; ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          if (l2 !== (65535 & n2.check)) {
            t2.msg = "header crc mismatch", n2.mode = 30;
            break;
          }
          l2 = 0, u2 = 0;
        }
        n2.head && (n2.head.hcrc = n2.flags >> 9 & 1, n2.head.done = true), t2.adler = n2.check = 0, n2.mode = 12;
        break;
      case 10:
        for (; u2 < 32; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        t2.adler = n2.check = Es(l2), l2 = 0, u2 = 0, n2.mode = 11;
      case 11:
        if (0 === n2.havedict) return t2.next_out = a2, t2.avail_out = h2, t2.next_in = o2, t2.avail_in = s2, n2.hold = l2, n2.bits = u2, 2;
        t2.adler = n2.check = 1, n2.mode = 12;
      case 12:
        if (5 === e2 || 6 === e2) break t;
      case 13:
        if (n2.last) {
          l2 >>>= 7 & u2, u2 -= 7 & u2, n2.mode = 27;
          break;
        }
        for (; u2 < 3; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        switch (n2.last = 1 & l2, u2 -= 1, 3 & (l2 >>>= 1)) {
          case 0:
            n2.mode = 14;
            break;
          case 1:
            if (Gs(n2), n2.mode = 20, 6 === e2) {
              l2 >>>= 2, u2 -= 2;
              break t;
            }
            break;
          case 2:
            n2.mode = 17;
            break;
          case 3:
            t2.msg = "invalid block type", n2.mode = 30;
        }
        l2 >>>= 2, u2 -= 2;
        break;
      case 14:
        for (l2 >>>= 7 & u2, u2 -= 7 & u2; u2 < 32; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        if ((65535 & l2) != (l2 >>> 16 ^ 65535)) {
          t2.msg = "invalid stored block lengths", n2.mode = 30;
          break;
        }
        if (n2.length = 65535 & l2, l2 = 0, u2 = 0, n2.mode = 15, 6 === e2) break t;
      case 15:
        n2.mode = 16;
      case 16:
        if (f2 = n2.length) {
          if (f2 > s2 && (f2 = s2), f2 > h2 && (f2 = h2), 0 === f2) break t;
          da.arraySet(i2, r2, o2, f2, a2), s2 -= f2, o2 += f2, h2 -= f2, a2 += f2, n2.length -= f2;
          break;
        }
        n2.mode = 12;
        break;
      case 17:
        for (; u2 < 14; ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        if (n2.nlen = 257 + (31 & l2), l2 >>>= 5, u2 -= 5, n2.ndist = 1 + (31 & l2), l2 >>>= 5, u2 -= 5, n2.ncode = 4 + (15 & l2), l2 >>>= 4, u2 -= 4, n2.nlen > 286 || n2.ndist > 30) {
          t2.msg = "too many length or distance symbols", n2.mode = 30;
          break;
        }
        n2.have = 0, n2.mode = 18;
      case 18:
        for (; n2.have < n2.ncode; ) {
          for (; u2 < 3; ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          n2.lens[T2[n2.have++]] = 7 & l2, l2 >>>= 3, u2 -= 3;
        }
        for (; n2.have < 19; ) n2.lens[T2[n2.have++]] = 0;
        if (n2.lencode = n2.lendyn, n2.lenbits = 7, F2 = { bits: n2.lenbits }, S2 = js(0, n2.lens, 0, 19, n2.lencode, 0, n2.work, F2), n2.lenbits = F2.bits, S2) {
          t2.msg = "invalid code lengths set", n2.mode = 30;
          break;
        }
        n2.have = 0, n2.mode = 19;
      case 19:
        for (; n2.have < n2.nlen + n2.ndist; ) {
          for (; y2 = (A = n2.lencode[l2 & (1 << n2.lenbits) - 1]) >>> 16 & 255, m2 = 65535 & A, !((v2 = A >>> 24) <= u2); ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          if (m2 < 16) l2 >>>= v2, u2 -= v2, n2.lens[n2.have++] = m2;
          else {
            if (16 === m2) {
              for (C2 = v2 + 2; u2 < C2; ) {
                if (0 === s2) break t;
                s2--, l2 += r2[o2++] << u2, u2 += 8;
              }
              if (l2 >>>= v2, u2 -= v2, 0 === n2.have) {
                t2.msg = "invalid bit length repeat", n2.mode = 30;
                break;
              }
              k = n2.lens[n2.have - 1], f2 = 3 + (3 & l2), l2 >>>= 2, u2 -= 2;
            } else if (17 === m2) {
              for (C2 = v2 + 3; u2 < C2; ) {
                if (0 === s2) break t;
                s2--, l2 += r2[o2++] << u2, u2 += 8;
              }
              u2 -= v2, k = 0, f2 = 3 + (7 & (l2 >>>= v2)), l2 >>>= 3, u2 -= 3;
            } else {
              for (C2 = v2 + 7; u2 < C2; ) {
                if (0 === s2) break t;
                s2--, l2 += r2[o2++] << u2, u2 += 8;
              }
              u2 -= v2, k = 0, f2 = 11 + (127 & (l2 >>>= v2)), l2 >>>= 7, u2 -= 7;
            }
            if (n2.have + f2 > n2.nlen + n2.ndist) {
              t2.msg = "invalid bit length repeat", n2.mode = 30;
              break;
            }
            for (; f2--; ) n2.lens[n2.have++] = k;
          }
        }
        if (30 === n2.mode) break;
        if (0 === n2.lens[256]) {
          t2.msg = "invalid code -- missing end-of-block", n2.mode = 30;
          break;
        }
        if (n2.lenbits = 9, F2 = { bits: n2.lenbits }, S2 = js(1, n2.lens, 0, n2.nlen, n2.lencode, 0, n2.work, F2), n2.lenbits = F2.bits, S2) {
          t2.msg = "invalid literal/lengths set", n2.mode = 30;
          break;
        }
        if (n2.distbits = 6, n2.distcode = n2.distdyn, F2 = { bits: n2.distbits }, S2 = js(2, n2.lens, n2.nlen, n2.ndist, n2.distcode, 0, n2.work, F2), n2.distbits = F2.bits, S2) {
          t2.msg = "invalid distances set", n2.mode = 30;
          break;
        }
        if (n2.mode = 20, 6 === e2) break t;
      case 20:
        n2.mode = 21;
      case 21:
        if (s2 >= 6 && h2 >= 258) {
          t2.next_out = a2, t2.avail_out = h2, t2.next_in = o2, t2.avail_in = s2, n2.hold = l2, n2.bits = u2, Rs(t2, d2), a2 = t2.next_out, i2 = t2.output, h2 = t2.avail_out, o2 = t2.next_in, r2 = t2.input, s2 = t2.avail_in, l2 = n2.hold, u2 = n2.bits, 12 === n2.mode && (n2.back = -1);
          break;
        }
        for (n2.back = 0; y2 = (A = n2.lencode[l2 & (1 << n2.lenbits) - 1]) >>> 16 & 255, m2 = 65535 & A, !((v2 = A >>> 24) <= u2); ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        if (y2 && 0 == (240 & y2)) {
          for (b2 = v2, w2 = y2, x2 = m2; y2 = (A = n2.lencode[x2 + ((l2 & (1 << b2 + w2) - 1) >> b2)]) >>> 16 & 255, m2 = 65535 & A, !(b2 + (v2 = A >>> 24) <= u2); ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          l2 >>>= b2, u2 -= b2, n2.back += b2;
        }
        if (l2 >>>= v2, u2 -= v2, n2.back += v2, n2.length = m2, 0 === y2) {
          n2.mode = 26;
          break;
        }
        if (32 & y2) {
          n2.back = -1, n2.mode = 12;
          break;
        }
        if (64 & y2) {
          t2.msg = "invalid literal/length code", n2.mode = 30;
          break;
        }
        n2.extra = 15 & y2, n2.mode = 22;
      case 22:
        if (n2.extra) {
          for (C2 = n2.extra; u2 < C2; ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          n2.length += l2 & (1 << n2.extra) - 1, l2 >>>= n2.extra, u2 -= n2.extra, n2.back += n2.extra;
        }
        n2.was = n2.length, n2.mode = 23;
      case 23:
        for (; y2 = (A = n2.distcode[l2 & (1 << n2.distbits) - 1]) >>> 16 & 255, m2 = 65535 & A, !((v2 = A >>> 24) <= u2); ) {
          if (0 === s2) break t;
          s2--, l2 += r2[o2++] << u2, u2 += 8;
        }
        if (0 == (240 & y2)) {
          for (b2 = v2, w2 = y2, x2 = m2; y2 = (A = n2.distcode[x2 + ((l2 & (1 << b2 + w2) - 1) >> b2)]) >>> 16 & 255, m2 = 65535 & A, !(b2 + (v2 = A >>> 24) <= u2); ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          l2 >>>= b2, u2 -= b2, n2.back += b2;
        }
        if (l2 >>>= v2, u2 -= v2, n2.back += v2, 64 & y2) {
          t2.msg = "invalid distance code", n2.mode = 30;
          break;
        }
        n2.offset = m2, n2.extra = 15 & y2, n2.mode = 24;
      case 24:
        if (n2.extra) {
          for (C2 = n2.extra; u2 < C2; ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          n2.offset += l2 & (1 << n2.extra) - 1, l2 >>>= n2.extra, u2 -= n2.extra, n2.back += n2.extra;
        }
        if (n2.offset > n2.dmax) {
          t2.msg = "invalid distance too far back", n2.mode = 30;
          break;
        }
        n2.mode = 25;
      case 25:
        if (0 === h2) break t;
        if (f2 = d2 - h2, n2.offset > f2) {
          if ((f2 = n2.offset - f2) > n2.whave && n2.sane) {
            t2.msg = "invalid distance too far back", n2.mode = 30;
            break;
          }
          f2 > n2.wnext ? (f2 -= n2.wnext, p2 = n2.wsize - f2) : p2 = n2.wnext - f2, f2 > n2.length && (f2 = n2.length), g2 = n2.window;
        } else g2 = i2, p2 = a2 - n2.offset, f2 = n2.length;
        f2 > h2 && (f2 = h2), h2 -= f2, n2.length -= f2;
        do {
          i2[a2++] = g2[p2++];
        } while (--f2);
        0 === n2.length && (n2.mode = 21);
        break;
      case 26:
        if (0 === h2) break t;
        i2[a2++] = n2.length, h2--, n2.mode = 21;
        break;
      case 27:
        if (n2.wrap) {
          for (; u2 < 32; ) {
            if (0 === s2) break t;
            s2--, l2 |= r2[o2++] << u2, u2 += 8;
          }
          if (d2 -= h2, t2.total_out += d2, n2.total += d2, d2 && (t2.adler = n2.check = n2.flags ? Za(n2.check, i2, d2, a2 - d2) : Ha(n2.check, i2, d2, a2 - d2)), d2 = h2, (n2.flags ? l2 : Es(l2)) !== n2.check) {
            t2.msg = "incorrect data check", n2.mode = 30;
            break;
          }
          l2 = 0, u2 = 0;
        }
        n2.mode = 28;
      case 28:
        if (n2.wrap && n2.flags) {
          for (; u2 < 32; ) {
            if (0 === s2) break t;
            s2--, l2 += r2[o2++] << u2, u2 += 8;
          }
          if (l2 !== (4294967295 & n2.total)) {
            t2.msg = "incorrect length check", n2.mode = 30;
            break;
          }
          l2 = 0, u2 = 0;
        }
        n2.mode = 29;
      case 29:
        S2 = 1;
        break t;
      case 30:
        S2 = -3;
        break t;
      case 31:
        return -4;
      case 32:
      default:
        return -2;
    }
    return t2.next_out = a2, t2.avail_out = h2, t2.next_in = o2, t2.avail_in = s2, n2.hold = l2, n2.bits = u2, (n2.wsize || d2 !== t2.avail_out && n2.mode < 30 && (n2.mode < 27 || 4 !== e2)) && Hs(t2, t2.output, t2.next_out, d2 - t2.avail_out), c2 -= t2.avail_in, d2 -= t2.avail_out, t2.total_in += c2, t2.total_out += d2, n2.total += d2, n2.wrap && d2 && (t2.adler = n2.check = n2.flags ? Za(n2.check, i2, d2, t2.next_out - d2) : Ha(n2.check, i2, d2, t2.next_out - d2)), t2.data_type = n2.bits + (n2.last ? 64 : 0) + (12 === n2.mode ? 128 : 0) + (20 === n2.mode || 15 === n2.mode ? 256 : 0), (0 === c2 && 0 === d2 || 4 === e2) && 0 === S2 && (S2 = -5), S2;
  }, inflateEnd: function(t2) {
    if (!t2 || !t2.state) return -2;
    var e2 = t2.state;
    return e2.window && (e2.window = null), t2.state = null, 0;
  }, inflateGetHeader: function(t2, e2) {
    var n2;
    return t2 && t2.state ? 0 == (2 & (n2 = t2.state).wrap) ? -2 : (n2.head = e2, e2.done = false, 0) : -2;
  }, inflateSetDictionary: function(t2, e2) {
    var n2, r2 = e2.length;
    return t2 && t2.state ? 0 !== (n2 = t2.state).wrap && 11 !== n2.mode ? -2 : 11 === n2.mode && Ha(1, e2, r2, 0) !== n2.check ? -3 : Hs(t2, e2, r2, r2) ? (n2.mode = 31, -4) : (n2.havedict = 1, 0) : -2;
  }, inflateInfo: "pako inflate (from Nodeca project)" };
  var Xs = { Z_NO_FLUSH: 0, Z_PARTIAL_FLUSH: 1, Z_SYNC_FLUSH: 2, Z_FULL_FLUSH: 3, Z_FINISH: 4, Z_BLOCK: 5, Z_TREES: 6, Z_OK: 0, Z_STREAM_END: 1, Z_NEED_DICT: 2, Z_ERRNO: -1, Z_STREAM_ERROR: -2, Z_DATA_ERROR: -3, Z_BUF_ERROR: -5, Z_NO_COMPRESSION: 0, Z_BEST_SPEED: 1, Z_BEST_COMPRESSION: 9, Z_DEFAULT_COMPRESSION: -1, Z_FILTERED: 1, Z_HUFFMAN_ONLY: 2, Z_RLE: 3, Z_FIXED: 4, Z_DEFAULT_STRATEGY: 0, Z_BINARY: 0, Z_TEXT: 1, Z_UNKNOWN: 2, Z_DEFLATED: 8 };
  var Zs = function() {
    this.text = 0, this.time = 0, this.xflags = 0, this.os = 0, this.extra = null, this.extra_len = 0, this.name = "", this.comment = "", this.hcrc = 0, this.done = false;
  };
  var Ys = Object.prototype.toString;
  function Js(t2) {
    if (!(this instanceof Js)) return new Js(t2);
    this.options = da.assign({ chunkSize: 16384, windowBits: 0, to: "" }, t2 || {});
    var e2 = this.options;
    e2.raw && e2.windowBits >= 0 && e2.windowBits < 16 && (e2.windowBits = -e2.windowBits, 0 === e2.windowBits && (e2.windowBits = -15)), !(e2.windowBits >= 0 && e2.windowBits < 16) || t2 && t2.windowBits || (e2.windowBits += 32), e2.windowBits > 15 && e2.windowBits < 48 && 0 == (15 & e2.windowBits) && (e2.windowBits |= 15), this.err = 0, this.msg = "", this.ended = false, this.chunks = [], this.strm = new Cs(), this.strm.avail_out = 0;
    var n2 = _s.inflateInit2(this.strm, e2.windowBits);
    if (n2 !== Xs.Z_OK) throw new Error(Ya[n2]);
    if (this.header = new Zs(), _s.inflateGetHeader(this.strm, this.header), e2.dictionary && ("string" == typeof e2.dictionary ? e2.dictionary = ws(e2.dictionary) : "[object ArrayBuffer]" === Ys.call(e2.dictionary) && (e2.dictionary = new Uint8Array(e2.dictionary)), e2.raw && (n2 = _s.inflateSetDictionary(this.strm, e2.dictionary)) !== Xs.Z_OK)) throw new Error(Ya[n2]);
  }
  function Qs(t2, e2) {
    var n2 = new Js(e2);
    if (n2.push(t2, true), n2.err) throw n2.msg || Ya[n2.err];
    return n2.result;
  }
  Js.prototype.push = function(t2, e2) {
    var n2, r2, i2, o2, a2, s2 = this.strm, h2 = this.options.chunkSize, l2 = this.options.dictionary, u2 = false;
    if (this.ended) return false;
    r2 = e2 === ~~e2 ? e2 : true === e2 ? Xs.Z_FINISH : Xs.Z_NO_FLUSH, "string" == typeof t2 ? s2.input = ks(t2) : "[object ArrayBuffer]" === Ys.call(t2) ? s2.input = new Uint8Array(t2) : s2.input = t2, s2.next_in = 0, s2.avail_in = s2.input.length;
    do {
      if (0 === s2.avail_out && (s2.output = new da.Buf8(h2), s2.next_out = 0, s2.avail_out = h2), (n2 = _s.inflate(s2, Xs.Z_NO_FLUSH)) === Xs.Z_NEED_DICT && l2 && (n2 = _s.inflateSetDictionary(this.strm, l2)), n2 === Xs.Z_BUF_ERROR && true === u2 && (n2 = Xs.Z_OK, u2 = false), n2 !== Xs.Z_STREAM_END && n2 !== Xs.Z_OK) return this.onEnd(n2), this.ended = true, false;
      s2.next_out && (0 !== s2.avail_out && n2 !== Xs.Z_STREAM_END && (0 !== s2.avail_in || r2 !== Xs.Z_FINISH && r2 !== Xs.Z_SYNC_FLUSH) || ("string" === this.options.to ? (i2 = Fs(s2.output, s2.next_out), o2 = s2.next_out - i2, a2 = Ss(s2.output, i2), s2.next_out = o2, s2.avail_out = h2 - o2, o2 && da.arraySet(s2.output, s2.output, i2, o2, 0), this.onData(a2)) : this.onData(da.shrinkBuf(s2.output, s2.next_out)))), 0 === s2.avail_in && 0 === s2.avail_out && (u2 = true);
    } while ((s2.avail_in > 0 || 0 === s2.avail_out) && n2 !== Xs.Z_STREAM_END);
    return n2 === Xs.Z_STREAM_END && (r2 = Xs.Z_FINISH), r2 === Xs.Z_FINISH ? (n2 = _s.inflateEnd(this.strm), this.onEnd(n2), this.ended = true, n2 === Xs.Z_OK) : r2 !== Xs.Z_SYNC_FLUSH || (this.onEnd(Xs.Z_OK), s2.avail_out = 0, true);
  }, Js.prototype.onData = function(t2) {
    this.chunks.push(t2);
  }, Js.prototype.onEnd = function(t2) {
    t2 === Xs.Z_OK && ("string" === this.options.to ? this.result = this.chunks.join("") : this.result = da.flattenChunks(this.chunks)), this.chunks = [], this.err = t2, this.msg = this.strm.msg;
  };
  var $s = { Inflate: Js, inflate: Qs, inflateRaw: function(t2, e2) {
    return (e2 = e2 || {}).raw = true, Qs(t2, e2);
  }, ungzip: Qs };
  var th = {};
  (0, da.assign)(th, Os, $s, Xs);
  var eh;
  var nh;
  var rh;
  var ih = th;
  var oh = {};
  oh.toRGBA8 = function(t2) {
    var e2 = t2.width, n2 = t2.height;
    if (null == t2.tabs.acTL) return [oh.toRGBA8.decodeImage(t2.data, e2, n2, t2).buffer];
    var r2 = [];
    null == t2.frames[0].data && (t2.frames[0].data = t2.data);
    for (var i2 = e2 * n2 * 4, o2 = new Uint8Array(i2), a2 = new Uint8Array(i2), s2 = new Uint8Array(i2), h2 = 0; h2 < t2.frames.length; h2++) {
      var l2 = t2.frames[h2], u2 = l2.rect.x, c2 = l2.rect.y, d2 = l2.rect.width, f2 = l2.rect.height, p2 = oh.toRGBA8.decodeImage(l2.data, d2, f2, t2);
      if (0 != h2) for (var g2 = 0; g2 < i2; g2++) s2[g2] = o2[g2];
      if (0 == l2.blend ? oh._copyTile(p2, d2, f2, o2, e2, n2, u2, c2, 0) : 1 == l2.blend && oh._copyTile(p2, d2, f2, o2, e2, n2, u2, c2, 1), r2.push(o2.buffer.slice(0)), 0 == l2.dispose) ;
      else if (1 == l2.dispose) oh._copyTile(a2, d2, f2, o2, e2, n2, u2, c2, 0);
      else if (2 == l2.dispose) for (g2 = 0; g2 < i2; g2++) o2[g2] = s2[g2];
    }
    return r2;
  }, oh.toRGBA8.decodeImage = function(t2, e2, n2, r2) {
    var i2 = e2 * n2, o2 = oh.decode._getBPP(r2), a2 = Math.ceil(e2 * o2 / 8), s2 = new Uint8Array(4 * i2), h2 = new Uint32Array(s2.buffer), l2 = r2.ctype, u2 = r2.depth, c2 = oh._bin.readUshort;
    if (6 == l2) {
      var d2 = i2 << 2;
      if (8 == u2) for (var f2 = 0; f2 < d2; f2 += 4) s2[f2] = t2[f2], s2[f2 + 1] = t2[f2 + 1], s2[f2 + 2] = t2[f2 + 2], s2[f2 + 3] = t2[f2 + 3];
      if (16 == u2) for (f2 = 0; f2 < d2; f2++) s2[f2] = t2[f2 << 1];
    } else if (2 == l2) {
      var p2 = r2.tabs.tRNS;
      if (null == p2) {
        if (8 == u2) for (f2 = 0; f2 < i2; f2++) {
          var g2 = 3 * f2;
          h2[f2] = 255 << 24 | t2[g2 + 2] << 16 | t2[g2 + 1] << 8 | t2[g2];
        }
        if (16 == u2) for (f2 = 0; f2 < i2; f2++) {
          g2 = 6 * f2;
          h2[f2] = 255 << 24 | t2[g2 + 4] << 16 | t2[g2 + 2] << 8 | t2[g2];
        }
      } else {
        var v2 = p2[0], y2 = p2[1], m2 = p2[2];
        if (8 == u2) for (f2 = 0; f2 < i2; f2++) {
          var b2 = f2 << 2;
          g2 = 3 * f2;
          h2[f2] = 255 << 24 | t2[g2 + 2] << 16 | t2[g2 + 1] << 8 | t2[g2], t2[g2] == v2 && t2[g2 + 1] == y2 && t2[g2 + 2] == m2 && (s2[b2 + 3] = 0);
        }
        if (16 == u2) for (f2 = 0; f2 < i2; f2++) {
          b2 = f2 << 2, g2 = 6 * f2;
          h2[f2] = 255 << 24 | t2[g2 + 4] << 16 | t2[g2 + 2] << 8 | t2[g2], c2(t2, g2) == v2 && c2(t2, g2 + 2) == y2 && c2(t2, g2 + 4) == m2 && (s2[b2 + 3] = 0);
        }
      }
    } else if (3 == l2) {
      var w2 = r2.tabs.PLTE, x2 = r2.tabs.tRNS, k = x2 ? x2.length : 0;
      if (1 == u2) for (var S2 = 0; S2 < n2; S2++) {
        var F2 = S2 * a2, C2 = S2 * e2;
        for (f2 = 0; f2 < e2; f2++) {
          b2 = C2 + f2 << 2;
          var A = 3 * (z2 = t2[F2 + (f2 >> 3)] >> 7 - ((7 & f2) << 0) & 1);
          s2[b2] = w2[A], s2[b2 + 1] = w2[A + 1], s2[b2 + 2] = w2[A + 2], s2[b2 + 3] = z2 < k ? x2[z2] : 255;
        }
      }
      if (2 == u2) for (S2 = 0; S2 < n2; S2++) for (F2 = S2 * a2, C2 = S2 * e2, f2 = 0; f2 < e2; f2++) {
        b2 = C2 + f2 << 2, A = 3 * (z2 = t2[F2 + (f2 >> 2)] >> 6 - ((3 & f2) << 1) & 3);
        s2[b2] = w2[A], s2[b2 + 1] = w2[A + 1], s2[b2 + 2] = w2[A + 2], s2[b2 + 3] = z2 < k ? x2[z2] : 255;
      }
      if (4 == u2) for (S2 = 0; S2 < n2; S2++) for (F2 = S2 * a2, C2 = S2 * e2, f2 = 0; f2 < e2; f2++) {
        b2 = C2 + f2 << 2, A = 3 * (z2 = t2[F2 + (f2 >> 1)] >> 4 - ((1 & f2) << 2) & 15);
        s2[b2] = w2[A], s2[b2 + 1] = w2[A + 1], s2[b2 + 2] = w2[A + 2], s2[b2 + 3] = z2 < k ? x2[z2] : 255;
      }
      if (8 == u2) for (f2 = 0; f2 < i2; f2++) {
        var z2;
        b2 = f2 << 2, A = 3 * (z2 = t2[f2]);
        s2[b2] = w2[A], s2[b2 + 1] = w2[A + 1], s2[b2 + 2] = w2[A + 2], s2[b2 + 3] = z2 < k ? x2[z2] : 255;
      }
    } else if (4 == l2) {
      if (8 == u2) for (f2 = 0; f2 < i2; f2++) {
        b2 = f2 << 2;
        var T2 = t2[O2 = f2 << 1];
        s2[b2] = T2, s2[b2 + 1] = T2, s2[b2 + 2] = T2, s2[b2 + 3] = t2[O2 + 1];
      }
      if (16 == u2) for (f2 = 0; f2 < i2; f2++) {
        var O2;
        b2 = f2 << 2, T2 = t2[O2 = f2 << 2];
        s2[b2] = T2, s2[b2 + 1] = T2, s2[b2 + 2] = T2, s2[b2 + 3] = t2[O2 + 2];
      }
    } else if (0 == l2) for (v2 = r2.tabs.tRNS ? r2.tabs.tRNS : -1, S2 = 0; S2 < n2; S2++) {
      var R2 = S2 * a2, B2 = S2 * e2;
      if (1 == u2) for (var N2 = 0; N2 < e2; N2++) {
        var P2 = (T2 = 255 * (t2[R2 + (N2 >>> 3)] >>> 7 - (7 & N2) & 1)) == 255 * v2 ? 0 : 255;
        h2[B2 + N2] = P2 << 24 | T2 << 16 | T2 << 8 | T2;
      }
      else if (2 == u2) for (N2 = 0; N2 < e2; N2++) {
        P2 = (T2 = 85 * (t2[R2 + (N2 >>> 2)] >>> 6 - ((3 & N2) << 1) & 3)) == 85 * v2 ? 0 : 255;
        h2[B2 + N2] = P2 << 24 | T2 << 16 | T2 << 8 | T2;
      }
      else if (4 == u2) for (N2 = 0; N2 < e2; N2++) {
        P2 = (T2 = 17 * (t2[R2 + (N2 >>> 1)] >>> 4 - ((1 & N2) << 2) & 15)) == 17 * v2 ? 0 : 255;
        h2[B2 + N2] = P2 << 24 | T2 << 16 | T2 << 8 | T2;
      }
      else if (8 == u2) for (N2 = 0; N2 < e2; N2++) {
        P2 = (T2 = t2[R2 + N2]) == v2 ? 0 : 255;
        h2[B2 + N2] = P2 << 24 | T2 << 16 | T2 << 8 | T2;
      }
      else if (16 == u2) for (N2 = 0; N2 < e2; N2++) {
        T2 = t2[R2 + (N2 << 1)], P2 = c2(t2, R2 + (N2 << f2)) == v2 ? 0 : 255;
        h2[B2 + N2] = P2 << 24 | T2 << 16 | T2 << 8 | T2;
      }
    }
    return s2;
  }, oh.decode = function(t2) {
    for (var e2, n2 = new Uint8Array(t2), r2 = 8, i2 = oh._bin, o2 = i2.readUshort, a2 = i2.readUint, s2 = { tabs: {}, frames: [] }, h2 = new Uint8Array(n2.length), l2 = 0, u2 = 0, c2 = [137, 80, 78, 71, 13, 10, 26, 10], d2 = 0; d2 < 8; d2++) if (n2[d2] != c2[d2]) throw "The input is not a PNG file!";
    for (; r2 < n2.length; ) {
      var f2 = i2.readUint(n2, r2);
      r2 += 4;
      var p2 = i2.readASCII(n2, r2, 4);
      if (r2 += 4, "IHDR" == p2) oh.decode._IHDR(n2, r2, s2);
      else if ("IDAT" == p2) {
        for (d2 = 0; d2 < f2; d2++) h2[l2 + d2] = n2[r2 + d2];
        l2 += f2;
      } else if ("acTL" == p2) s2.tabs[p2] = { num_frames: a2(n2, r2), num_plays: a2(n2, r2 + 4) }, e2 = new Uint8Array(n2.length);
      else if ("fcTL" == p2) {
        var g2;
        if (0 != u2) (g2 = s2.frames[s2.frames.length - 1]).data = oh.decode._decompress(s2, e2.slice(0, u2), g2.rect.width, g2.rect.height), u2 = 0;
        var v2 = { x: a2(n2, r2 + 12), y: a2(n2, r2 + 16), width: a2(n2, r2 + 4), height: a2(n2, r2 + 8) }, y2 = o2(n2, r2 + 22);
        y2 = o2(n2, r2 + 20) / (0 == y2 ? 100 : y2);
        var m2 = { rect: v2, delay: Math.round(1e3 * y2), dispose: n2[r2 + 24], blend: n2[r2 + 25] };
        s2.frames.push(m2);
      } else if ("fdAT" == p2) {
        for (d2 = 0; d2 < f2 - 4; d2++) e2[u2 + d2] = n2[r2 + d2 + 4];
        u2 += f2 - 4;
      } else if ("pHYs" == p2) s2.tabs[p2] = [i2.readUint(n2, r2), i2.readUint(n2, r2 + 4), n2[r2 + 8]];
      else if ("cHRM" == p2) {
        s2.tabs[p2] = [];
        for (d2 = 0; d2 < 8; d2++) s2.tabs[p2].push(i2.readUint(n2, r2 + 4 * d2));
      } else if ("tEXt" == p2) {
        null == s2.tabs[p2] && (s2.tabs[p2] = {});
        var b2 = i2.nextZero(n2, r2), w2 = i2.readASCII(n2, r2, b2 - r2), x2 = i2.readASCII(n2, b2 + 1, r2 + f2 - b2 - 1);
        s2.tabs[p2][w2] = x2;
      } else if ("iTXt" == p2) {
        null == s2.tabs[p2] && (s2.tabs[p2] = {});
        b2 = 0;
        var k = r2;
        b2 = i2.nextZero(n2, k);
        w2 = i2.readASCII(n2, k, b2 - k);
        k = b2 + 1, k += 2, b2 = i2.nextZero(n2, k);
        i2.readASCII(n2, k, b2 - k);
        k = b2 + 1, b2 = i2.nextZero(n2, k);
        i2.readUTF8(n2, k, b2 - k);
        k = b2 + 1;
        x2 = i2.readUTF8(n2, k, f2 - (k - r2));
        s2.tabs[p2][w2] = x2;
      } else if ("PLTE" == p2) s2.tabs[p2] = i2.readBytes(n2, r2, f2);
      else if ("hIST" == p2) {
        var S2 = s2.tabs.PLTE.length / 3;
        s2.tabs[p2] = [];
        for (d2 = 0; d2 < S2; d2++) s2.tabs[p2].push(o2(n2, r2 + 2 * d2));
      } else if ("tRNS" == p2) 3 == s2.ctype ? s2.tabs[p2] = i2.readBytes(n2, r2, f2) : 0 == s2.ctype ? s2.tabs[p2] = o2(n2, r2) : 2 == s2.ctype && (s2.tabs[p2] = [o2(n2, r2), o2(n2, r2 + 2), o2(n2, r2 + 4)]);
      else if ("gAMA" == p2) s2.tabs[p2] = i2.readUint(n2, r2) / 1e5;
      else if ("sRGB" == p2) s2.tabs[p2] = n2[r2];
      else if ("bKGD" == p2) 0 == s2.ctype || 4 == s2.ctype ? s2.tabs[p2] = [o2(n2, r2)] : 2 == s2.ctype || 6 == s2.ctype ? s2.tabs[p2] = [o2(n2, r2), o2(n2, r2 + 2), o2(n2, r2 + 4)] : 3 == s2.ctype && (s2.tabs[p2] = n2[r2]);
      else if ("IEND" == p2) break;
      r2 += f2;
      i2.readUint(n2, r2);
      r2 += 4;
    }
    0 != u2 && ((g2 = s2.frames[s2.frames.length - 1]).data = oh.decode._decompress(s2, e2.slice(0, u2), g2.rect.width, g2.rect.height), u2 = 0);
    return s2.data = oh.decode._decompress(s2, h2, s2.width, s2.height), delete s2.compress, delete s2.interlace, delete s2.filter, s2;
  }, oh.decode._decompress = function(t2, e2, n2, r2) {
    var i2 = oh.decode._getBPP(t2), o2 = Math.ceil(n2 * i2 / 8), a2 = new Uint8Array((o2 + 1 + t2.interlace) * r2);
    return e2 = oh.decode._inflate(e2, a2), 0 == t2.interlace ? e2 = oh.decode._filterZero(e2, t2, 0, n2, r2) : 1 == t2.interlace && (e2 = oh.decode._readInterlace(e2, t2)), e2;
  }, oh.decode._inflate = function(t2, e2) {
    return oh.inflateRaw(new Uint8Array(t2.buffer, 2, t2.length - 6), e2);
  }, oh.inflateRaw = ((rh = {}).H = {}, rh.H.N = function(t2, e2) {
    var n2, r2, i2 = Uint8Array, o2 = 0, a2 = 0, s2 = 0, h2 = 0, l2 = 0, u2 = 0, c2 = 0, d2 = 0, f2 = 0;
    if (3 == t2[0] && 0 == t2[1]) return e2 || new i2(0);
    var p2 = rh.H, g2 = p2.b, v2 = p2.e, y2 = p2.R, m2 = p2.n, b2 = p2.A, w2 = p2.Z, x2 = p2.m, k = null == e2;
    for (k && (e2 = new i2(t2.length >>> 2 << 3)); 0 == o2; ) if (o2 = g2(t2, f2, 1), a2 = g2(t2, f2 + 1, 2), f2 += 3, 0 != a2) {
      if (k && (e2 = rh.H.W(e2, d2 + (1 << 17))), 1 == a2 && (n2 = x2.J, r2 = x2.h, u2 = 511, c2 = 31), 2 == a2) {
        s2 = v2(t2, f2, 5) + 257, h2 = v2(t2, f2 + 5, 5) + 1, l2 = v2(t2, f2 + 10, 4) + 4, f2 += 14;
        for (var S2 = 1, F2 = 0; F2 < 38; F2 += 2) x2.Q[F2] = 0, x2.Q[F2 + 1] = 0;
        for (F2 = 0; F2 < l2; F2++) {
          var C2 = v2(t2, f2 + 3 * F2, 3);
          x2.Q[1 + (x2.X[F2] << 1)] = C2, C2 > S2 && (S2 = C2);
        }
        f2 += 3 * l2, m2(x2.Q, S2), b2(x2.Q, S2, x2.u), n2 = x2.w, r2 = x2.d, f2 = y2(x2.u, (1 << S2) - 1, s2 + h2, t2, f2, x2.v);
        var A = p2.V(x2.v, 0, s2, x2.C);
        u2 = (1 << A) - 1;
        var z2 = p2.V(x2.v, s2, h2, x2.D);
        c2 = (1 << z2) - 1, m2(x2.C, A), b2(x2.C, A, n2), m2(x2.D, z2), b2(x2.D, z2, r2);
      }
      for (; ; ) {
        var T2 = n2[w2(t2, f2) & u2];
        f2 += 15 & T2;
        var O2 = T2 >>> 4;
        if (O2 >>> 8 == 0) e2[d2++] = O2;
        else {
          if (256 == O2) break;
          var R2 = d2 + O2 - 254;
          if (O2 > 264) {
            var B2 = x2.q[O2 - 257];
            R2 = d2 + (B2 >>> 3) + v2(t2, f2, 7 & B2), f2 += 7 & B2;
          }
          var N2 = r2[w2(t2, f2) & c2];
          f2 += 15 & N2;
          var P2 = N2 >>> 4, D2 = x2.c[P2], j2 = (D2 >>> 4) + g2(t2, f2, 15 & D2);
          for (f2 += 15 & D2; d2 < R2; ) e2[d2] = e2[d2++ - j2], e2[d2] = e2[d2++ - j2], e2[d2] = e2[d2++ - j2], e2[d2] = e2[d2++ - j2];
          d2 = R2;
        }
      }
    } else {
      0 != (7 & f2) && (f2 += 8 - (7 & f2));
      var E2 = 4 + (f2 >>> 3), I2 = t2[E2 - 4] | t2[E2 - 3] << 8;
      k && (e2 = rh.H.W(e2, d2 + I2)), e2.set(new i2(t2.buffer, t2.byteOffset + E2, I2), d2), f2 = E2 + I2 << 3, d2 += I2;
    }
    return e2.length == d2 ? e2 : e2.slice(0, d2);
  }, rh.H.W = function(t2, e2) {
    var n2 = t2.length;
    if (e2 <= n2) return t2;
    var r2 = new Uint8Array(n2 << 1);
    return r2.set(t2, 0), r2;
  }, rh.H.R = function(t2, e2, n2, r2, i2, o2) {
    for (var a2 = rh.H.e, s2 = rh.H.Z, h2 = 0; h2 < n2; ) {
      var l2 = t2[s2(r2, i2) & e2];
      i2 += 15 & l2;
      var u2 = l2 >>> 4;
      if (u2 <= 15) o2[h2] = u2, h2++;
      else {
        var c2 = 0, d2 = 0;
        16 == u2 ? (d2 = 3 + a2(r2, i2, 2), i2 += 2, c2 = o2[h2 - 1]) : 17 == u2 ? (d2 = 3 + a2(r2, i2, 3), i2 += 3) : 18 == u2 && (d2 = 11 + a2(r2, i2, 7), i2 += 7);
        for (var f2 = h2 + d2; h2 < f2; ) o2[h2] = c2, h2++;
      }
    }
    return i2;
  }, rh.H.V = function(t2, e2, n2, r2) {
    for (var i2 = 0, o2 = 0, a2 = r2.length >>> 1; o2 < n2; ) {
      var s2 = t2[o2 + e2];
      r2[o2 << 1] = 0, r2[1 + (o2 << 1)] = s2, s2 > i2 && (i2 = s2), o2++;
    }
    for (; o2 < a2; ) r2[o2 << 1] = 0, r2[1 + (o2 << 1)] = 0, o2++;
    return i2;
  }, rh.H.n = function(t2, e2) {
    for (var n2, r2, i2, o2, a2 = rh.H.m, s2 = t2.length, h2 = a2.j, l2 = 0; l2 <= e2; l2++) h2[l2] = 0;
    for (l2 = 1; l2 < s2; l2 += 2) h2[t2[l2]]++;
    var u2 = a2.K;
    for (n2 = 0, h2[0] = 0, r2 = 1; r2 <= e2; r2++) n2 = n2 + h2[r2 - 1] << 1, u2[r2] = n2;
    for (i2 = 0; i2 < s2; i2 += 2) 0 != (o2 = t2[i2 + 1]) && (t2[i2] = u2[o2], u2[o2]++);
  }, rh.H.A = function(t2, e2, n2) {
    for (var r2 = t2.length, i2 = rh.H.m.r, o2 = 0; o2 < r2; o2 += 2) if (0 != t2[o2 + 1]) for (var a2 = o2 >> 1, s2 = t2[o2 + 1], h2 = a2 << 4 | s2, l2 = e2 - s2, u2 = t2[o2] << l2, c2 = u2 + (1 << l2); u2 != c2; ) n2[i2[u2] >>> 15 - e2] = h2, u2++;
  }, rh.H.l = function(t2, e2) {
    for (var n2 = rh.H.m.r, r2 = 15 - e2, i2 = 0; i2 < t2.length; i2 += 2) {
      var o2 = t2[i2] << e2 - t2[i2 + 1];
      t2[i2] = n2[o2] >>> r2;
    }
  }, rh.H.M = function(t2, e2, n2) {
    n2 <<= 7 & e2;
    var r2 = e2 >>> 3;
    t2[r2] |= n2, t2[r2 + 1] |= n2 >>> 8;
  }, rh.H.I = function(t2, e2, n2) {
    n2 <<= 7 & e2;
    var r2 = e2 >>> 3;
    t2[r2] |= n2, t2[r2 + 1] |= n2 >>> 8, t2[r2 + 2] |= n2 >>> 16;
  }, rh.H.e = function(t2, e2, n2) {
    return (t2[e2 >>> 3] | t2[1 + (e2 >>> 3)] << 8) >>> (7 & e2) & (1 << n2) - 1;
  }, rh.H.b = function(t2, e2, n2) {
    return (t2[e2 >>> 3] | t2[1 + (e2 >>> 3)] << 8 | t2[2 + (e2 >>> 3)] << 16) >>> (7 & e2) & (1 << n2) - 1;
  }, rh.H.Z = function(t2, e2) {
    return (t2[e2 >>> 3] | t2[1 + (e2 >>> 3)] << 8 | t2[2 + (e2 >>> 3)] << 16) >>> (7 & e2);
  }, rh.H.i = function(t2, e2) {
    return (t2[e2 >>> 3] | t2[1 + (e2 >>> 3)] << 8 | t2[2 + (e2 >>> 3)] << 16 | t2[3 + (e2 >>> 3)] << 24) >>> (7 & e2);
  }, rh.H.m = (eh = Uint16Array, nh = Uint32Array, { K: new eh(16), j: new eh(16), X: [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15], S: [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258, 999, 999, 999], T: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0, 0, 0, 0], q: new eh(32), p: [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577, 65535, 65535], z: [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 0, 0], c: new nh(32), J: new eh(512), _: [], h: new eh(32), $: [], w: new eh(32768), C: [], v: [], d: new eh(32768), D: [], u: new eh(512), Q: [], r: new eh(32768), s: new nh(286), Y: new nh(30), a: new nh(19), t: new nh(15e3), k: new eh(65536), g: new eh(32768) }), (function() {
    for (var t2 = rh.H.m, e2 = 0; e2 < 32768; e2++) {
      var n2 = e2;
      n2 = (4278255360 & (n2 = (4042322160 & (n2 = (3435973836 & (n2 = (2863311530 & n2) >>> 1 | (1431655765 & n2) << 1)) >>> 2 | (858993459 & n2) << 2)) >>> 4 | (252645135 & n2) << 4)) >>> 8 | (16711935 & n2) << 8, t2.r[e2] = (n2 >>> 16 | n2 << 16) >>> 17;
    }
    function r2(t3, e3, n3) {
      for (; 0 != e3--; ) t3.push(0, n3);
    }
    for (e2 = 0; e2 < 32; e2++) t2.q[e2] = t2.S[e2] << 3 | t2.T[e2], t2.c[e2] = t2.p[e2] << 4 | t2.z[e2];
    r2(t2._, 144, 8), r2(t2._, 112, 9), r2(t2._, 24, 7), r2(t2._, 8, 8), rh.H.n(t2._, 9), rh.H.A(t2._, 9, t2.J), rh.H.l(t2._, 9), r2(t2.$, 32, 5), rh.H.n(t2.$, 5), rh.H.A(t2.$, 5, t2.h), rh.H.l(t2.$, 5), r2(t2.Q, 19, 0), r2(t2.C, 286, 0), r2(t2.D, 30, 0), r2(t2.v, 320, 0);
  })(), rh.H.N), oh.decode._readInterlace = function(t2, e2) {
    for (var n2 = e2.width, r2 = e2.height, i2 = oh.decode._getBPP(e2), o2 = i2 >> 3, a2 = Math.ceil(n2 * i2 / 8), s2 = new Uint8Array(r2 * a2), h2 = 0, l2 = [0, 0, 4, 0, 2, 0, 1], u2 = [0, 4, 0, 2, 0, 1, 0], c2 = [8, 8, 8, 4, 4, 2, 2], d2 = [8, 8, 4, 4, 2, 2, 1], f2 = 0; f2 < 7; ) {
      for (var p2 = c2[f2], g2 = d2[f2], v2 = 0, y2 = 0, m2 = l2[f2]; m2 < r2; ) m2 += p2, y2++;
      for (var b2 = u2[f2]; b2 < n2; ) b2 += g2, v2++;
      var w2 = Math.ceil(v2 * i2 / 8);
      oh.decode._filterZero(t2, e2, h2, v2, y2);
      for (var x2 = 0, k = l2[f2]; k < r2; ) {
        for (var S2 = u2[f2], F2 = h2 + x2 * w2 << 3; S2 < n2; ) {
          var C2;
          if (1 == i2) C2 = (C2 = t2[F2 >> 3]) >> 7 - (7 & F2) & 1, s2[k * a2 + (S2 >> 3)] |= C2 << 7 - ((7 & S2) << 0);
          if (2 == i2) C2 = (C2 = t2[F2 >> 3]) >> 6 - (7 & F2) & 3, s2[k * a2 + (S2 >> 2)] |= C2 << 6 - ((3 & S2) << 1);
          if (4 == i2) C2 = (C2 = t2[F2 >> 3]) >> 4 - (7 & F2) & 15, s2[k * a2 + (S2 >> 1)] |= C2 << 4 - ((1 & S2) << 2);
          if (i2 >= 8) for (var A = k * a2 + S2 * o2, z2 = 0; z2 < o2; z2++) s2[A + z2] = t2[(F2 >> 3) + z2];
          F2 += i2, S2 += g2;
        }
        x2++, k += p2;
      }
      v2 * y2 != 0 && (h2 += y2 * (1 + w2)), f2 += 1;
    }
    return s2;
  }, oh.decode._getBPP = function(t2) {
    return [1, null, 3, 1, 2, null, 4][t2.ctype] * t2.depth;
  }, oh.decode._filterZero = function(t2, e2, n2, r2, i2) {
    var o2 = oh.decode._getBPP(e2), a2 = Math.ceil(r2 * o2 / 8), s2 = oh.decode._paeth;
    o2 = Math.ceil(o2 / 8);
    var h2 = 0, l2 = 1, u2 = t2[n2], c2 = 0;
    if (u2 > 1 && (t2[n2] = [0, 0, 1][u2 - 2]), 3 == u2) for (c2 = o2; c2 < a2; c2++) t2[c2 + 1] = t2[c2 + 1] + (t2[c2 + 1 - o2] >>> 1) & 255;
    for (var d2 = 0; d2 < i2; d2++) if (c2 = 0, 0 == (u2 = t2[(l2 = (h2 = n2 + d2 * a2) + d2 + 1) - 1])) for (; c2 < a2; c2++) t2[h2 + c2] = t2[l2 + c2];
    else if (1 == u2) {
      for (; c2 < o2; c2++) t2[h2 + c2] = t2[l2 + c2];
      for (; c2 < a2; c2++) t2[h2 + c2] = t2[l2 + c2] + t2[h2 + c2 - o2];
    } else if (2 == u2) for (; c2 < a2; c2++) t2[h2 + c2] = t2[l2 + c2] + t2[h2 + c2 - a2];
    else if (3 == u2) {
      for (; c2 < o2; c2++) t2[h2 + c2] = t2[l2 + c2] + (t2[h2 + c2 - a2] >>> 1);
      for (; c2 < a2; c2++) t2[h2 + c2] = t2[l2 + c2] + (t2[h2 + c2 - a2] + t2[h2 + c2 - o2] >>> 1);
    } else {
      for (; c2 < o2; c2++) t2[h2 + c2] = t2[l2 + c2] + s2(0, t2[h2 + c2 - a2], 0);
      for (; c2 < a2; c2++) t2[h2 + c2] = t2[l2 + c2] + s2(t2[h2 + c2 - o2], t2[h2 + c2 - a2], t2[h2 + c2 - o2 - a2]);
    }
    return t2;
  }, oh.decode._paeth = function(t2, e2, n2) {
    var r2 = t2 + e2 - n2, i2 = r2 - t2, o2 = r2 - e2, a2 = r2 - n2;
    return i2 * i2 <= o2 * o2 && i2 * i2 <= a2 * a2 ? t2 : o2 * o2 <= a2 * a2 ? e2 : n2;
  }, oh.decode._IHDR = function(t2, e2, n2) {
    var r2 = oh._bin;
    n2.width = r2.readUint(t2, e2), e2 += 4, n2.height = r2.readUint(t2, e2), e2 += 4, n2.depth = t2[e2], e2++, n2.ctype = t2[e2], e2++, n2.compress = t2[e2], e2++, n2.filter = t2[e2], e2++, n2.interlace = t2[e2], e2++;
  }, oh._bin = { nextZero: function(t2, e2) {
    for (; 0 != t2[e2]; ) e2++;
    return e2;
  }, readUshort: function(t2, e2) {
    return t2[e2] << 8 | t2[e2 + 1];
  }, writeUshort: function(t2, e2, n2) {
    t2[e2] = n2 >> 8 & 255, t2[e2 + 1] = 255 & n2;
  }, readUint: function(t2, e2) {
    return 16777216 * t2[e2] + (t2[e2 + 1] << 16 | t2[e2 + 2] << 8 | t2[e2 + 3]);
  }, writeUint: function(t2, e2, n2) {
    t2[e2] = n2 >> 24 & 255, t2[e2 + 1] = n2 >> 16 & 255, t2[e2 + 2] = n2 >> 8 & 255, t2[e2 + 3] = 255 & n2;
  }, readASCII: function(t2, e2, n2) {
    for (var r2 = "", i2 = 0; i2 < n2; i2++) r2 += String.fromCharCode(t2[e2 + i2]);
    return r2;
  }, writeASCII: function(t2, e2, n2) {
    for (var r2 = 0; r2 < n2.length; r2++) t2[e2 + r2] = n2.charCodeAt(r2);
  }, readBytes: function(t2, e2, n2) {
    for (var r2 = [], i2 = 0; i2 < n2; i2++) r2.push(t2[e2 + i2]);
    return r2;
  }, pad: function(t2) {
    return t2.length < 2 ? "0" + t2 : t2;
  }, readUTF8: function(t2, e2, n2) {
    for (var r2, i2 = "", o2 = 0; o2 < n2; o2++) i2 += "%" + oh._bin.pad(t2[e2 + o2].toString(16));
    try {
      r2 = decodeURIComponent(i2);
    } catch (r3) {
      return oh._bin.readASCII(t2, e2, n2);
    }
    return r2;
  } }, oh._copyTile = function(t2, e2, n2, r2, i2, o2, a2, s2, h2) {
    for (var l2 = Math.min(e2, i2), u2 = Math.min(n2, o2), c2 = 0, d2 = 0, f2 = 0; f2 < u2; f2++) for (var p2 = 0; p2 < l2; p2++) if (a2 >= 0 && s2 >= 0 ? (c2 = f2 * e2 + p2 << 2, d2 = (s2 + f2) * i2 + a2 + p2 << 2) : (c2 = (-s2 + f2) * e2 - a2 + p2 << 2, d2 = f2 * i2 + p2 << 2), 0 == h2) r2[d2] = t2[c2], r2[d2 + 1] = t2[c2 + 1], r2[d2 + 2] = t2[c2 + 2], r2[d2 + 3] = t2[c2 + 3];
    else if (1 == h2) {
      var g2 = t2[c2 + 3] * (1 / 255), v2 = t2[c2] * g2, y2 = t2[c2 + 1] * g2, m2 = t2[c2 + 2] * g2, b2 = r2[d2 + 3] * (1 / 255), w2 = r2[d2] * b2, x2 = r2[d2 + 1] * b2, k = r2[d2 + 2] * b2, S2 = 1 - g2, F2 = g2 + b2 * S2, C2 = 0 == F2 ? 0 : 1 / F2;
      r2[d2 + 3] = 255 * F2, r2[d2 + 0] = (v2 + w2 * S2) * C2, r2[d2 + 1] = (y2 + x2 * S2) * C2, r2[d2 + 2] = (m2 + k * S2) * C2;
    } else if (2 == h2) {
      g2 = t2[c2 + 3], v2 = t2[c2], y2 = t2[c2 + 1], m2 = t2[c2 + 2], b2 = r2[d2 + 3], w2 = r2[d2], x2 = r2[d2 + 1], k = r2[d2 + 2];
      g2 == b2 && v2 == w2 && y2 == x2 && m2 == k ? (r2[d2] = 0, r2[d2 + 1] = 0, r2[d2 + 2] = 0, r2[d2 + 3] = 0) : (r2[d2] = v2, r2[d2 + 1] = y2, r2[d2 + 2] = m2, r2[d2 + 3] = g2);
    } else if (3 == h2) {
      g2 = t2[c2 + 3], v2 = t2[c2], y2 = t2[c2 + 1], m2 = t2[c2 + 2], b2 = r2[d2 + 3], w2 = r2[d2], x2 = r2[d2 + 1], k = r2[d2 + 2];
      if (g2 == b2 && v2 == w2 && y2 == x2 && m2 == k) continue;
      if (g2 < 220 && b2 > 20) return false;
    }
    return true;
  }, oh.encode = function(t2, e2, n2, r2, i2, o2, a2) {
    null == r2 && (r2 = 0), null == a2 && (a2 = false);
    var s2 = oh.encode.compress(t2, e2, n2, r2, [false, false, false, 0, a2]);
    return oh.encode.compressPNG(s2, -1), oh.encode._main(s2, e2, n2, i2, o2);
  }, oh.encodeLL = function(t2, e2, n2, r2, i2, o2, a2, s2) {
    for (var h2 = { ctype: 0 + (1 == r2 ? 0 : 2) + (0 == i2 ? 0 : 4), depth: o2, frames: [] }, l2 = (r2 + i2) * o2, u2 = l2 * e2, c2 = 0; c2 < t2.length; c2++) h2.frames.push({ rect: { x: 0, y: 0, width: e2, height: n2 }, img: new Uint8Array(t2[c2]), blend: 0, dispose: 1, bpp: Math.ceil(l2 / 8), bpl: Math.ceil(u2 / 8) });
    return oh.encode.compressPNG(h2, 0, true), oh.encode._main(h2, e2, n2, a2, s2);
  }, oh.encode._main = function(t2, e2, n2, r2, i2) {
    null == i2 && (i2 = {});
    var o2 = oh.crc.crc, a2 = oh._bin.writeUint, s2 = oh._bin.writeUshort, h2 = oh._bin.writeASCII, l2 = 8, u2 = t2.frames.length > 1, c2 = false, d2 = 33 + (u2 ? 20 : 0);
    if (null != i2.sRGB && (d2 += 13), null != i2.pHYs && (d2 += 21), 3 == t2.ctype) {
      for (var f2 = t2.plte.length, p2 = 0; p2 < f2; p2++) t2.plte[p2] >>> 24 != 255 && (c2 = true);
      d2 += 8 + 3 * f2 + 4 + (c2 ? 8 + 1 * f2 + 4 : 0);
    }
    for (var g2 = 0; g2 < t2.frames.length; g2++) {
      u2 && (d2 += 38), d2 += (F2 = t2.frames[g2]).cimg.length + 12, 0 != g2 && (d2 += 4);
    }
    d2 += 12;
    var v2 = new Uint8Array(d2), y2 = [137, 80, 78, 71, 13, 10, 26, 10];
    for (p2 = 0; p2 < 8; p2++) v2[p2] = y2[p2];
    if (a2(v2, l2, 13), h2(v2, l2 += 4, "IHDR"), a2(v2, l2 += 4, e2), a2(v2, l2 += 4, n2), v2[l2 += 4] = t2.depth, v2[++l2] = t2.ctype, v2[++l2] = 0, v2[++l2] = 0, v2[++l2] = 0, a2(v2, ++l2, o2(v2, l2 - 17, 17)), l2 += 4, null != i2.sRGB && (a2(v2, l2, 1), h2(v2, l2 += 4, "sRGB"), v2[l2 += 4] = i2.sRGB, a2(v2, ++l2, o2(v2, l2 - 5, 5)), l2 += 4), null != i2.pHYs && (a2(v2, l2, 9), h2(v2, l2 += 4, "pHYs"), a2(v2, l2 += 4, i2.pHYs[0]), a2(v2, l2 += 4, i2.pHYs[1]), v2[l2 += 4] = i2.pHYs[2], a2(v2, ++l2, o2(v2, l2 - 13, 13)), l2 += 4), u2 && (a2(v2, l2, 8), h2(v2, l2 += 4, "acTL"), a2(v2, l2 += 4, t2.frames.length), a2(v2, l2 += 4, null != i2.loop ? i2.loop : 0), a2(v2, l2 += 4, o2(v2, l2 - 12, 12)), l2 += 4), 3 == t2.ctype) {
      a2(v2, l2, 3 * (f2 = t2.plte.length)), h2(v2, l2 += 4, "PLTE"), l2 += 4;
      for (p2 = 0; p2 < f2; p2++) {
        var m2 = 3 * p2, b2 = t2.plte[p2], w2 = 255 & b2, x2 = b2 >>> 8 & 255, k = b2 >>> 16 & 255;
        v2[l2 + m2 + 0] = w2, v2[l2 + m2 + 1] = x2, v2[l2 + m2 + 2] = k;
      }
      if (a2(v2, l2 += 3 * f2, o2(v2, l2 - 3 * f2 - 4, 3 * f2 + 4)), l2 += 4, c2) {
        a2(v2, l2, f2), h2(v2, l2 += 4, "tRNS"), l2 += 4;
        for (p2 = 0; p2 < f2; p2++) v2[l2 + p2] = t2.plte[p2] >>> 24 & 255;
        a2(v2, l2 += f2, o2(v2, l2 - f2 - 4, f2 + 4)), l2 += 4;
      }
    }
    var S2 = 0;
    for (g2 = 0; g2 < t2.frames.length; g2++) {
      var F2 = t2.frames[g2];
      u2 && (a2(v2, l2, 26), h2(v2, l2 += 4, "fcTL"), a2(v2, l2 += 4, S2++), a2(v2, l2 += 4, F2.rect.width), a2(v2, l2 += 4, F2.rect.height), a2(v2, l2 += 4, F2.rect.x), a2(v2, l2 += 4, F2.rect.y), s2(v2, l2 += 4, r2[g2]), s2(v2, l2 += 2, 1e3), v2[l2 += 2] = F2.dispose, v2[++l2] = F2.blend, a2(v2, ++l2, o2(v2, l2 - 30, 30)), l2 += 4);
      var C2 = F2.cimg;
      a2(v2, l2, (f2 = C2.length) + (0 == g2 ? 0 : 4));
      var A = l2 += 4;
      h2(v2, l2, 0 == g2 ? "IDAT" : "fdAT"), l2 += 4, 0 != g2 && (a2(v2, l2, S2++), l2 += 4), v2.set(C2, l2), a2(v2, l2 += f2, o2(v2, A, l2 - A)), l2 += 4;
    }
    return a2(v2, l2, 0), h2(v2, l2 += 4, "IEND"), a2(v2, l2 += 4, o2(v2, l2 - 4, 4)), l2 += 4, v2.buffer;
  }, oh.encode.compressPNG = function(t2, e2, n2) {
    for (var r2 = 0; r2 < t2.frames.length; r2++) {
      var i2 = t2.frames[r2], o2 = (i2.rect.width, i2.rect.height), a2 = new Uint8Array(o2 * i2.bpl + o2);
      i2.cimg = oh.encode._filterZero(i2.img, o2, i2.bpp, i2.bpl, a2, e2, n2);
    }
  }, oh.encode.compress = function(t2, e2, n2, r2, i2) {
    for (var o2 = i2[0], a2 = i2[1], s2 = i2[2], h2 = i2[3], l2 = i2[4], u2 = 6, c2 = 8, d2 = 255, f2 = 0; f2 < t2.length; f2++) for (var p2 = new Uint8Array(t2[f2]), g2 = p2.length, v2 = 0; v2 < g2; v2 += 4) d2 &= p2[v2 + 3];
    var y2 = 255 != d2, m2 = oh.encode.framize(t2, e2, n2, o2, a2, s2), b2 = {}, w2 = [], x2 = [];
    if (0 != r2) {
      var k = [];
      for (v2 = 0; v2 < m2.length; v2++) k.push(m2[v2].img.buffer);
      var S2 = oh.encode.concatRGBA(k), F2 = oh.quantize(S2, r2), C2 = 0, A = new Uint8Array(F2.abuf);
      for (v2 = 0; v2 < m2.length; v2++) {
        var z2 = (G2 = m2[v2].img).length;
        x2.push(new Uint8Array(F2.inds.buffer, C2 >> 2, z2 >> 2));
        for (f2 = 0; f2 < z2; f2 += 4) G2[f2] = A[C2 + f2], G2[f2 + 1] = A[C2 + f2 + 1], G2[f2 + 2] = A[C2 + f2 + 2], G2[f2 + 3] = A[C2 + f2 + 3];
        C2 += z2;
      }
      for (v2 = 0; v2 < F2.plte.length; v2++) w2.push(F2.plte[v2].est.rgba);
    } else for (f2 = 0; f2 < m2.length; f2++) {
      var T2 = m2[f2], O2 = new Uint32Array(T2.img.buffer), R2 = T2.rect.width, B2 = (g2 = O2.length, new Uint8Array(g2));
      x2.push(B2);
      for (v2 = 0; v2 < g2; v2++) {
        var N2 = O2[v2];
        if (0 != v2 && N2 == O2[v2 - 1]) B2[v2] = B2[v2 - 1];
        else if (v2 > R2 && N2 == O2[v2 - R2]) B2[v2] = B2[v2 - R2];
        else {
          var P2 = b2[N2];
          if (null == P2 && (b2[N2] = P2 = w2.length, w2.push(N2), w2.length >= 300)) break;
          B2[v2] = P2;
        }
      }
    }
    var D2 = w2.length;
    D2 <= 256 && 0 == l2 && (c2 = D2 <= 2 ? 1 : D2 <= 4 ? 2 : D2 <= 16 ? 4 : 8, c2 = Math.max(c2, h2));
    for (f2 = 0; f2 < m2.length; f2++) {
      (T2 = m2[f2]).rect.x, T2.rect.y, R2 = T2.rect.width;
      var j2 = T2.rect.height, E2 = T2.img, I2 = (new Uint32Array(E2.buffer), 4 * R2), M2 = 4;
      if (D2 <= 256 && 0 == l2) {
        I2 = Math.ceil(c2 * R2 / 8);
        for (var U2 = new Uint8Array(I2 * j2), V2 = x2[f2], W2 = 0; W2 < j2; W2++) {
          v2 = W2 * I2;
          var q2 = W2 * R2;
          if (8 == c2) for (var K2 = 0; K2 < R2; K2++) U2[v2 + K2] = V2[q2 + K2];
          else if (4 == c2) for (K2 = 0; K2 < R2; K2++) U2[v2 + (K2 >> 1)] |= V2[q2 + K2] << 4 - 4 * (1 & K2);
          else if (2 == c2) for (K2 = 0; K2 < R2; K2++) U2[v2 + (K2 >> 2)] |= V2[q2 + K2] << 6 - 2 * (3 & K2);
          else if (1 == c2) for (K2 = 0; K2 < R2; K2++) U2[v2 + (K2 >> 3)] |= V2[q2 + K2] << 7 - 1 * (7 & K2);
        }
        E2 = U2, u2 = 3, M2 = 1;
      } else if (0 == y2 && 1 == m2.length) {
        U2 = new Uint8Array(R2 * j2 * 3);
        var L2 = R2 * j2;
        for (v2 = 0; v2 < L2; v2++) {
          var G2, H2 = 4 * v2;
          U2[G2 = 3 * v2] = E2[H2], U2[G2 + 1] = E2[H2 + 1], U2[G2 + 2] = E2[H2 + 2];
        }
        E2 = U2, u2 = 2, M2 = 3, I2 = 3 * R2;
      }
      T2.img = E2, T2.bpl = I2, T2.bpp = M2;
    }
    return { ctype: u2, depth: c2, plte: w2, frames: m2 };
  }, oh.encode.framize = function(t2, e2, n2, r2, i2, o2) {
    for (var a2 = [], s2 = 0; s2 < t2.length; s2++) {
      var h2, l2 = new Uint8Array(t2[s2]), u2 = new Uint32Array(l2.buffer), c2 = 0, d2 = 0, f2 = e2, p2 = n2, g2 = r2 ? 1 : 0;
      if (0 != s2) {
        for (var v2 = o2 || r2 || 1 == s2 || 0 != a2[s2 - 2].dispose ? 1 : 2, y2 = 0, m2 = 1e9, b2 = 0; b2 < v2; b2++) {
          for (var w2 = new Uint8Array(t2[s2 - 1 - b2]), x2 = new Uint32Array(t2[s2 - 1 - b2]), k = e2, S2 = n2, F2 = -1, C2 = -1, A = 0; A < n2; A++) for (var z2 = 0; z2 < e2; z2++) {
            u2[D2 = A * e2 + z2] != x2[D2] && (z2 < k && (k = z2), z2 > F2 && (F2 = z2), A < S2 && (S2 = A), A > C2 && (C2 = A));
          }
          -1 == F2 && (k = S2 = F2 = C2 = 0), i2 && (1 == (1 & k) && k--, 1 == (1 & S2) && S2--);
          var T2 = (F2 - k + 1) * (C2 - S2 + 1);
          T2 < m2 && (m2 = T2, y2 = b2, c2 = k, d2 = S2, f2 = F2 - k + 1, p2 = C2 - S2 + 1);
        }
        w2 = new Uint8Array(t2[s2 - 1 - y2]);
        1 == y2 && (a2[s2 - 1].dispose = 2), h2 = new Uint8Array(f2 * p2 * 4), oh._copyTile(w2, e2, n2, h2, f2, p2, -c2, -d2, 0), 1 == (g2 = oh._copyTile(l2, e2, n2, h2, f2, p2, -c2, -d2, 3) ? 1 : 0) ? oh.encode._prepareDiff(l2, e2, n2, h2, { x: c2, y: d2, width: f2, height: p2 }) : oh._copyTile(l2, e2, n2, h2, f2, p2, -c2, -d2, 0);
      } else h2 = l2.slice(0);
      a2.push({ rect: { x: c2, y: d2, width: f2, height: p2 }, img: h2, blend: g2, dispose: 0 });
    }
    if (r2) for (s2 = 0; s2 < a2.length; s2++) {
      if (1 != (j2 = a2[s2]).blend) {
        var O2 = j2.rect, R2 = a2[s2 - 1].rect, B2 = Math.min(O2.x, R2.x), N2 = Math.min(O2.y, R2.y), P2 = { x: B2, y: N2, width: Math.max(O2.x + O2.width, R2.x + R2.width) - B2, height: Math.max(O2.y + O2.height, R2.y + R2.height) - N2 };
        a2[s2 - 1].dispose = 1, s2 - 1 != 0 && oh.encode._updateFrame(t2, e2, n2, a2, s2 - 1, P2, i2), oh.encode._updateFrame(t2, e2, n2, a2, s2, P2, i2);
      }
    }
    if (1 != t2.length) for (var D2 = 0; D2 < a2.length; D2++) {
      var j2;
      (j2 = a2[D2]).rect.width * j2.rect.height;
    }
    return a2;
  }, oh.encode._updateFrame = function(t2, e2, n2, r2, i2, o2, a2) {
    for (var s2 = Uint8Array, h2 = Uint32Array, l2 = new s2(t2[i2 - 1]), u2 = new h2(t2[i2 - 1]), c2 = i2 + 1 < t2.length ? new s2(t2[i2 + 1]) : null, d2 = new s2(t2[i2]), f2 = new h2(d2.buffer), p2 = e2, g2 = n2, v2 = -1, y2 = -1, m2 = 0; m2 < o2.height; m2++) for (var b2 = 0; b2 < o2.width; b2++) {
      var w2 = o2.x + b2, x2 = o2.y + m2, k = x2 * e2 + w2, S2 = f2[k];
      0 == S2 || 0 == r2[i2 - 1].dispose && u2[k] == S2 && (null == c2 || 0 != c2[4 * k + 3]) || (w2 < p2 && (p2 = w2), w2 > v2 && (v2 = w2), x2 < g2 && (g2 = x2), x2 > y2 && (y2 = x2));
    }
    -1 == v2 && (p2 = g2 = v2 = y2 = 0), a2 && (1 == (1 & p2) && p2--, 1 == (1 & g2) && g2--), o2 = { x: p2, y: g2, width: v2 - p2 + 1, height: y2 - g2 + 1 };
    var F2 = r2[i2];
    F2.rect = o2, F2.blend = 1, F2.img = new Uint8Array(o2.width * o2.height * 4), 0 == r2[i2 - 1].dispose ? (oh._copyTile(l2, e2, n2, F2.img, o2.width, o2.height, -o2.x, -o2.y, 0), oh.encode._prepareDiff(d2, e2, n2, F2.img, o2)) : oh._copyTile(d2, e2, n2, F2.img, o2.width, o2.height, -o2.x, -o2.y, 0);
  }, oh.encode._prepareDiff = function(t2, e2, n2, r2, i2) {
    oh._copyTile(t2, e2, n2, r2, i2.width, i2.height, -i2.x, -i2.y, 2);
  }, oh.encode._filterZero = function(t2, e2, n2, r2, i2, o2, a2) {
    var s2, h2 = [], l2 = [0, 1, 2, 3, 4];
    -1 != o2 ? l2 = [o2] : (e2 * r2 > 5e5 || 1 == n2) && (l2 = [0]), a2 && (s2 = { level: 0 });
    for (var u2 = a2 && null != UZIP ? UZIP : ih, c2 = 0; c2 < l2.length; c2++) {
      for (var d2 = 0; d2 < e2; d2++) oh.encode._filterLine(i2, t2, d2, r2, n2, l2[c2]);
      h2.push(u2.deflate(i2, s2));
    }
    var f2, p2 = 1e9;
    for (c2 = 0; c2 < h2.length; c2++) h2[c2].length < p2 && (f2 = c2, p2 = h2[c2].length);
    return h2[f2];
  }, oh.encode._filterLine = function(t2, e2, n2, r2, i2, o2) {
    var a2 = n2 * r2, s2 = a2 + n2, h2 = oh.decode._paeth;
    if (t2[s2] = o2, s2++, 0 == o2) if (r2 < 500) for (var l2 = 0; l2 < r2; l2++) t2[s2 + l2] = e2[a2 + l2];
    else t2.set(new Uint8Array(e2.buffer, a2, r2), s2);
    else if (1 == o2) {
      for (l2 = 0; l2 < i2; l2++) t2[s2 + l2] = e2[a2 + l2];
      for (l2 = i2; l2 < r2; l2++) t2[s2 + l2] = e2[a2 + l2] - e2[a2 + l2 - i2] + 256 & 255;
    } else if (0 == n2) {
      for (l2 = 0; l2 < i2; l2++) t2[s2 + l2] = e2[a2 + l2];
      if (2 == o2) for (l2 = i2; l2 < r2; l2++) t2[s2 + l2] = e2[a2 + l2];
      if (3 == o2) for (l2 = i2; l2 < r2; l2++) t2[s2 + l2] = e2[a2 + l2] - (e2[a2 + l2 - i2] >> 1) + 256 & 255;
      if (4 == o2) for (l2 = i2; l2 < r2; l2++) t2[s2 + l2] = e2[a2 + l2] - h2(e2[a2 + l2 - i2], 0, 0) + 256 & 255;
    } else {
      if (2 == o2) for (l2 = 0; l2 < r2; l2++) t2[s2 + l2] = e2[a2 + l2] + 256 - e2[a2 + l2 - r2] & 255;
      if (3 == o2) {
        for (l2 = 0; l2 < i2; l2++) t2[s2 + l2] = e2[a2 + l2] + 256 - (e2[a2 + l2 - r2] >> 1) & 255;
        for (l2 = i2; l2 < r2; l2++) t2[s2 + l2] = e2[a2 + l2] + 256 - (e2[a2 + l2 - r2] + e2[a2 + l2 - i2] >> 1) & 255;
      }
      if (4 == o2) {
        for (l2 = 0; l2 < i2; l2++) t2[s2 + l2] = e2[a2 + l2] + 256 - h2(0, e2[a2 + l2 - r2], 0) & 255;
        for (l2 = i2; l2 < r2; l2++) t2[s2 + l2] = e2[a2 + l2] + 256 - h2(e2[a2 + l2 - i2], e2[a2 + l2 - r2], e2[a2 + l2 - i2 - r2]) & 255;
      }
    }
  }, oh.crc = { table: (function() {
    for (var t2 = new Uint32Array(256), e2 = 0; e2 < 256; e2++) {
      for (var n2 = e2, r2 = 0; r2 < 8; r2++) 1 & n2 ? n2 = 3988292384 ^ n2 >>> 1 : n2 >>>= 1;
      t2[e2] = n2;
    }
    return t2;
  })(), update: function(t2, e2, n2, r2) {
    for (var i2 = 0; i2 < r2; i2++) t2 = oh.crc.table[255 & (t2 ^ e2[n2 + i2])] ^ t2 >>> 8;
    return t2;
  }, crc: function(t2, e2, n2) {
    return 4294967295 ^ oh.crc.update(4294967295, t2, e2, n2);
  } }, oh.quantize = function(t2, e2) {
    for (var n2 = new Uint8Array(t2), r2 = n2.slice(0), i2 = new Uint32Array(r2.buffer), o2 = oh.quantize.getKDtree(r2, e2), a2 = o2[0], s2 = o2[1], h2 = (oh.quantize.planeDst, n2), l2 = i2, u2 = h2.length, c2 = new Uint8Array(n2.length >> 2), d2 = 0; d2 < u2; d2 += 4) {
      var f2 = h2[d2] * (1 / 255), p2 = h2[d2 + 1] * (1 / 255), g2 = h2[d2 + 2] * (1 / 255), v2 = h2[d2 + 3] * (1 / 255), y2 = oh.quantize.getNearest(a2, f2, p2, g2, v2);
      c2[d2 >> 2] = y2.ind, l2[d2 >> 2] = y2.est.rgba;
    }
    return { abuf: r2.buffer, inds: c2, plte: s2 };
  }, oh.quantize.getKDtree = function(t2, e2, n2) {
    null == n2 && (n2 = 1e-4);
    var r2 = new Uint32Array(t2.buffer), i2 = { i0: 0, i1: t2.length, bst: null, est: null, tdst: 0, left: null, right: null };
    i2.bst = oh.quantize.stats(t2, i2.i0, i2.i1), i2.est = oh.quantize.estats(i2.bst);
    for (var o2 = [i2]; o2.length < e2; ) {
      for (var a2 = 0, s2 = 0, h2 = 0; h2 < o2.length; h2++) o2[h2].est.L > a2 && (a2 = o2[h2].est.L, s2 = h2);
      if (a2 < n2) break;
      var l2 = o2[s2], u2 = oh.quantize.splitPixels(t2, r2, l2.i0, l2.i1, l2.est.e, l2.est.eMq255);
      if (l2.i0 >= u2 || l2.i1 <= u2) l2.est.L = 0;
      else {
        var c2 = { i0: l2.i0, i1: u2, bst: null, est: null, tdst: 0, left: null, right: null };
        c2.bst = oh.quantize.stats(t2, c2.i0, c2.i1), c2.est = oh.quantize.estats(c2.bst);
        var d2 = { i0: u2, i1: l2.i1, bst: null, est: null, tdst: 0, left: null, right: null };
        d2.bst = { R: [], m: [], N: l2.bst.N - c2.bst.N };
        for (h2 = 0; h2 < 16; h2++) d2.bst.R[h2] = l2.bst.R[h2] - c2.bst.R[h2];
        for (h2 = 0; h2 < 4; h2++) d2.bst.m[h2] = l2.bst.m[h2] - c2.bst.m[h2];
        d2.est = oh.quantize.estats(d2.bst), l2.left = c2, l2.right = d2, o2[s2] = c2, o2.push(d2);
      }
    }
    o2.sort((function(t3, e3) {
      return e3.bst.N - t3.bst.N;
    }));
    for (h2 = 0; h2 < o2.length; h2++) o2[h2].ind = h2;
    return [i2, o2];
  }, oh.quantize.getNearest = function(t2, e2, n2, r2, i2) {
    if (null == t2.left) return t2.tdst = oh.quantize.dist(t2.est.q, e2, n2, r2, i2), t2;
    var o2 = oh.quantize.planeDst(t2.est, e2, n2, r2, i2), a2 = t2.left, s2 = t2.right;
    o2 > 0 && (a2 = t2.right, s2 = t2.left);
    var h2 = oh.quantize.getNearest(a2, e2, n2, r2, i2);
    if (h2.tdst <= o2 * o2) return h2;
    var l2 = oh.quantize.getNearest(s2, e2, n2, r2, i2);
    return l2.tdst < h2.tdst ? l2 : h2;
  }, oh.quantize.planeDst = function(t2, e2, n2, r2, i2) {
    var o2 = t2.e;
    return o2[0] * e2 + o2[1] * n2 + o2[2] * r2 + o2[3] * i2 - t2.eMq;
  }, oh.quantize.dist = function(t2, e2, n2, r2, i2) {
    var o2 = e2 - t2[0], a2 = n2 - t2[1], s2 = r2 - t2[2], h2 = i2 - t2[3];
    return o2 * o2 + a2 * a2 + s2 * s2 + h2 * h2;
  }, oh.quantize.splitPixels = function(t2, e2, n2, r2, i2, o2) {
    var a2 = oh.quantize.vecDot;
    for (r2 -= 4; n2 < r2; ) {
      for (; a2(t2, n2, i2) <= o2; ) n2 += 4;
      for (; a2(t2, r2, i2) > o2; ) r2 -= 4;
      if (n2 >= r2) break;
      var s2 = e2[n2 >> 2];
      e2[n2 >> 2] = e2[r2 >> 2], e2[r2 >> 2] = s2, n2 += 4, r2 -= 4;
    }
    for (; a2(t2, n2, i2) > o2; ) n2 -= 4;
    return n2 + 4;
  }, oh.quantize.vecDot = function(t2, e2, n2) {
    return t2[e2] * n2[0] + t2[e2 + 1] * n2[1] + t2[e2 + 2] * n2[2] + t2[e2 + 3] * n2[3];
  }, oh.quantize.stats = function(t2, e2, n2) {
    for (var r2 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], i2 = [0, 0, 0, 0], o2 = n2 - e2 >> 2, a2 = e2; a2 < n2; a2 += 4) {
      var s2 = t2[a2] * (1 / 255), h2 = t2[a2 + 1] * (1 / 255), l2 = t2[a2 + 2] * (1 / 255), u2 = t2[a2 + 3] * (1 / 255);
      i2[0] += s2, i2[1] += h2, i2[2] += l2, i2[3] += u2, r2[0] += s2 * s2, r2[1] += s2 * h2, r2[2] += s2 * l2, r2[3] += s2 * u2, r2[5] += h2 * h2, r2[6] += h2 * l2, r2[7] += h2 * u2, r2[10] += l2 * l2, r2[11] += l2 * u2, r2[15] += u2 * u2;
    }
    return r2[4] = r2[1], r2[8] = r2[2], r2[9] = r2[6], r2[12] = r2[3], r2[13] = r2[7], r2[14] = r2[11], { R: r2, m: i2, N: o2 };
  }, oh.quantize.estats = function(t2) {
    var e2 = t2.R, n2 = t2.m, r2 = t2.N, i2 = n2[0], o2 = n2[1], a2 = n2[2], s2 = n2[3], h2 = 0 == r2 ? 0 : 1 / r2, l2 = [e2[0] - i2 * i2 * h2, e2[1] - i2 * o2 * h2, e2[2] - i2 * a2 * h2, e2[3] - i2 * s2 * h2, e2[4] - o2 * i2 * h2, e2[5] - o2 * o2 * h2, e2[6] - o2 * a2 * h2, e2[7] - o2 * s2 * h2, e2[8] - a2 * i2 * h2, e2[9] - a2 * o2 * h2, e2[10] - a2 * a2 * h2, e2[11] - a2 * s2 * h2, e2[12] - s2 * i2 * h2, e2[13] - s2 * o2 * h2, e2[14] - s2 * a2 * h2, e2[15] - s2 * s2 * h2], u2 = l2, c2 = oh.M4, d2 = [0.5, 0.5, 0.5, 0.5], f2 = 0, p2 = 0;
    if (0 != r2) for (var g2 = 0; g2 < 10 && (d2 = c2.multVec(u2, d2), p2 = Math.sqrt(c2.dot(d2, d2)), d2 = c2.sml(1 / p2, d2), !(Math.abs(p2 - f2) < 1e-9)); g2++) f2 = p2;
    var v2 = [i2 * h2, o2 * h2, a2 * h2, s2 * h2];
    return { Cov: l2, q: v2, e: d2, L: f2, eMq255: c2.dot(c2.sml(255, v2), d2), eMq: c2.dot(d2, v2), rgba: (Math.round(255 * v2[3]) << 24 | Math.round(255 * v2[2]) << 16 | Math.round(255 * v2[1]) << 8 | Math.round(255 * v2[0]) << 0) >>> 0 };
  }, oh.M4 = { multVec: function(t2, e2) {
    return [t2[0] * e2[0] + t2[1] * e2[1] + t2[2] * e2[2] + t2[3] * e2[3], t2[4] * e2[0] + t2[5] * e2[1] + t2[6] * e2[2] + t2[7] * e2[3], t2[8] * e2[0] + t2[9] * e2[1] + t2[10] * e2[2] + t2[11] * e2[3], t2[12] * e2[0] + t2[13] * e2[1] + t2[14] * e2[2] + t2[15] * e2[3]];
  }, dot: function(t2, e2) {
    return t2[0] * e2[0] + t2[1] * e2[1] + t2[2] * e2[2] + t2[3] * e2[3];
  }, sml: function(t2, e2) {
    return [t2 * e2[0], t2 * e2[1], t2 * e2[2], t2 * e2[3]];
  } }, oh.encode.concatRGBA = function(t2) {
    for (var e2 = 0, n2 = 0; n2 < t2.length; n2++) e2 += t2[n2].byteLength;
    var r2 = new Uint8Array(e2), i2 = 0;
    for (n2 = 0; n2 < t2.length; n2++) {
      for (var o2 = new Uint8Array(t2[n2]), a2 = o2.length, s2 = 0; s2 < a2; s2 += 4) {
        var h2 = o2[s2], l2 = o2[s2 + 1], u2 = o2[s2 + 2], c2 = o2[s2 + 3];
        0 == c2 && (h2 = l2 = u2 = 0), r2[i2 + s2] = h2, r2[i2 + s2 + 1] = l2, r2[i2 + s2 + 2] = u2, r2[i2 + s2 + 3] = c2;
      }
      i2 += a2;
    }
    return r2.buffer;
  };
  var ah;
  !(function(t2) {
    t2.Greyscale = "Greyscale", t2.Truecolour = "Truecolour", t2.IndexedColour = "IndexedColour", t2.GreyscaleWithAlpha = "GreyscaleWithAlpha", t2.TruecolourWithAlpha = "TruecolourWithAlpha";
  })(ah || (ah = {}));
  var sh;
  var hh;
  var lh;
  var uh;
  var ch = (function() {
    function t2(t3) {
      var e2 = oh.decode(t3), n2 = oh.toRGBA8(e2);
      if (n2.length > 1) throw new Error("Animated PNGs are not supported");
      var r2 = (function(t4) {
        for (var e3 = Math.floor(t4.length / 4), n3 = new Uint8Array(3 * e3), r3 = new Uint8Array(1 * e3), i3 = 0, o3 = 0, a2 = 0; i3 < t4.length; ) n3[o3++] = t4[i3++], n3[o3++] = t4[i3++], n3[o3++] = t4[i3++], r3[a2++] = t4[i3++];
        return { rgbChannel: n3, alphaChannel: r3 };
      })(new Uint8Array(n2[0])), i2 = r2.rgbChannel, o2 = r2.alphaChannel;
      this.rgbChannel = i2, o2.some((function(t4) {
        return t4 < 255;
      })) && (this.alphaChannel = o2), this.type = (function(t4) {
        if (0 === t4) return ah.Greyscale;
        if (2 === t4) return ah.Truecolour;
        if (3 === t4) return ah.IndexedColour;
        if (4 === t4) return ah.GreyscaleWithAlpha;
        if (6 === t4) return ah.TruecolourWithAlpha;
        throw new Error("Unknown color type: " + t4);
      })(e2.ctype), this.width = e2.width, this.height = e2.height, this.bitsPerComponent = 8;
    }
    return t2.load = function(e2) {
      return new t2(e2);
    }, t2;
  })();
  var dh = (function() {
    function t2(t3) {
      this.image = t3, this.bitsPerComponent = t3.bitsPerComponent, this.width = t3.width, this.height = t3.height, this.colorSpace = "DeviceRGB";
    }
    return t2.for = function(e2) {
      return r(this, void 0, void 0, (function() {
        return i(this, (function(n2) {
          return [2, new t2(ch.load(e2))];
        }));
      }));
    }, t2.prototype.embedIntoContext = function(t3, e2) {
      return r(this, void 0, void 0, (function() {
        var n2, r2;
        return i(this, (function(i2) {
          return n2 = this.embedAlphaChannel(t3), r2 = t3.flateStream(this.image.rgbChannel, { Type: "XObject", Subtype: "Image", BitsPerComponent: this.image.bitsPerComponent, Width: this.image.width, Height: this.image.height, ColorSpace: this.colorSpace, SMask: n2 }), e2 ? (t3.assign(e2, r2), [2, e2]) : [2, t3.register(r2)];
        }));
      }));
    }, t2.prototype.embedAlphaChannel = function(t3) {
      if (this.image.alphaChannel) {
        var e2 = t3.flateStream(this.image.alphaChannel, { Type: "XObject", Subtype: "Image", Height: this.image.height, Width: this.image.width, BitsPerComponent: this.image.bitsPerComponent, ColorSpace: "DeviceGray", Decode: [0, 1] });
        return t3.register(e2);
      }
    }, t2;
  })();
  var fh = (function() {
    function t2(t3, e2, n2) {
      this.bytes = t3, this.start = e2 || 0, this.pos = this.start, this.end = e2 && n2 ? e2 + n2 : this.bytes.length;
    }
    return Object.defineProperty(t2.prototype, "length", { get: function() {
      return this.end - this.start;
    }, enumerable: false, configurable: true }), Object.defineProperty(t2.prototype, "isEmpty", { get: function() {
      return 0 === this.length;
    }, enumerable: false, configurable: true }), t2.prototype.getByte = function() {
      return this.pos >= this.end ? -1 : this.bytes[this.pos++];
    }, t2.prototype.getUint16 = function() {
      var t3 = this.getByte(), e2 = this.getByte();
      return -1 === t3 || -1 === e2 ? -1 : (t3 << 8) + e2;
    }, t2.prototype.getInt32 = function() {
      return (this.getByte() << 24) + (this.getByte() << 16) + (this.getByte() << 8) + this.getByte();
    }, t2.prototype.getBytes = function(t3, e2) {
      void 0 === e2 && (e2 = false);
      var n2 = this.bytes, r2 = this.pos, i2 = this.end;
      if (t3) {
        var o2 = r2 + t3;
        o2 > i2 && (o2 = i2), this.pos = o2;
        a2 = n2.subarray(r2, o2);
        return e2 ? new Uint8ClampedArray(a2) : a2;
      }
      var a2 = n2.subarray(r2, i2);
      return e2 ? new Uint8ClampedArray(a2) : a2;
    }, t2.prototype.peekByte = function() {
      var t3 = this.getByte();
      return this.pos--, t3;
    }, t2.prototype.peekBytes = function(t3, e2) {
      void 0 === e2 && (e2 = false);
      var n2 = this.getBytes(t3, e2);
      return this.pos -= n2.length, n2;
    }, t2.prototype.skip = function(t3) {
      t3 || (t3 = 1), this.pos += t3;
    }, t2.prototype.reset = function() {
      this.pos = this.start;
    }, t2.prototype.moveStart = function() {
      this.start = this.pos;
    }, t2.prototype.makeSubStream = function(e2, n2) {
      return new t2(this.bytes, e2, n2);
    }, t2.prototype.decode = function() {
      return this.bytes;
    }, t2;
  })();
  var ph = new Uint8Array(0);
  var gh = (function() {
    function t2(t3) {
      if (this.pos = 0, this.bufferLength = 0, this.eof = false, this.buffer = ph, this.minBufferLength = 512, t3) for (; this.minBufferLength < t3; ) this.minBufferLength *= 2;
    }
    return Object.defineProperty(t2.prototype, "isEmpty", { get: function() {
      for (; !this.eof && 0 === this.bufferLength; ) this.readBlock();
      return 0 === this.bufferLength;
    }, enumerable: false, configurable: true }), t2.prototype.getByte = function() {
      for (var t3 = this.pos; this.bufferLength <= t3; ) {
        if (this.eof) return -1;
        this.readBlock();
      }
      return this.buffer[this.pos++];
    }, t2.prototype.getUint16 = function() {
      var t3 = this.getByte(), e2 = this.getByte();
      return -1 === t3 || -1 === e2 ? -1 : (t3 << 8) + e2;
    }, t2.prototype.getInt32 = function() {
      return (this.getByte() << 24) + (this.getByte() << 16) + (this.getByte() << 8) + this.getByte();
    }, t2.prototype.getBytes = function(t3, e2) {
      var n2;
      void 0 === e2 && (e2 = false);
      var r2 = this.pos;
      if (t3) {
        for (this.ensureBuffer(r2 + t3), n2 = r2 + t3; !this.eof && this.bufferLength < n2; ) this.readBlock();
        var i2 = this.bufferLength;
        n2 > i2 && (n2 = i2);
      } else {
        for (; !this.eof; ) this.readBlock();
        n2 = this.bufferLength;
      }
      this.pos = n2;
      var o2 = this.buffer.subarray(r2, n2);
      return !e2 || o2 instanceof Uint8ClampedArray ? o2 : new Uint8ClampedArray(o2);
    }, t2.prototype.peekByte = function() {
      var t3 = this.getByte();
      return this.pos--, t3;
    }, t2.prototype.peekBytes = function(t3, e2) {
      void 0 === e2 && (e2 = false);
      var n2 = this.getBytes(t3, e2);
      return this.pos -= n2.length, n2;
    }, t2.prototype.skip = function(t3) {
      t3 || (t3 = 1), this.pos += t3;
    }, t2.prototype.reset = function() {
      this.pos = 0;
    }, t2.prototype.makeSubStream = function(t3, e2) {
      for (var n2 = t3 + e2; this.bufferLength <= n2 && !this.eof; ) this.readBlock();
      return new fh(this.buffer, t3, e2);
    }, t2.prototype.decode = function() {
      for (; !this.eof; ) this.readBlock();
      return this.buffer.subarray(0, this.bufferLength);
    }, t2.prototype.readBlock = function() {
      throw new Hn(this.constructor.name, "readBlock");
    }, t2.prototype.ensureBuffer = function(t3) {
      var e2 = this.buffer;
      if (t3 <= e2.byteLength) return e2;
      for (var n2 = this.minBufferLength; n2 < t3; ) n2 *= 2;
      var r2 = new Uint8Array(n2);
      return r2.set(e2), this.buffer = r2;
    }, t2;
  })();
  var vh = function(t2) {
    return 32 === t2 || 9 === t2 || 13 === t2 || 10 === t2;
  };
  var yh = (function(t2) {
    function n2(e2, n3) {
      var r2 = t2.call(this, n3) || this;
      return r2.stream = e2, r2.input = new Uint8Array(5), n3 && (n3 *= 0.8), r2;
    }
    return e(n2, t2), n2.prototype.readBlock = function() {
      for (var t3 = this.stream, e2 = t3.getByte(); vh(e2); ) e2 = t3.getByte();
      if (-1 !== e2 && 126 !== e2) {
        var n3, r2, i2 = this.bufferLength;
        if (122 === e2) {
          for (n3 = this.ensureBuffer(i2 + 4), r2 = 0; r2 < 4; ++r2) n3[i2 + r2] = 0;
          this.bufferLength += 4;
        } else {
          var o2 = this.input;
          for (o2[0] = e2, r2 = 1; r2 < 5; ++r2) {
            for (e2 = t3.getByte(); vh(e2); ) e2 = t3.getByte();
            if (o2[r2] = e2, -1 === e2 || 126 === e2) break;
          }
          if (n3 = this.ensureBuffer(i2 + r2 - 1), this.bufferLength += r2 - 1, r2 < 5) {
            for (; r2 < 5; ++r2) o2[r2] = 117;
            this.eof = true;
          }
          var a2 = 0;
          for (r2 = 0; r2 < 5; ++r2) a2 = 85 * a2 + (o2[r2] - 33);
          for (r2 = 3; r2 >= 0; --r2) n3[i2 + r2] = 255 & a2, a2 >>= 8;
        }
      } else this.eof = true;
    }, n2;
  })(gh);
  var mh = (function(t2) {
    function n2(e2, n3) {
      var r2 = t2.call(this, n3) || this;
      return r2.stream = e2, r2.firstDigit = -1, n3 && (n3 *= 0.5), r2;
    }
    return e(n2, t2), n2.prototype.readBlock = function() {
      var t3 = this.stream.getBytes(8e3);
      if (t3.length) {
        for (var e2 = t3.length + 1 >> 1, n3 = this.ensureBuffer(this.bufferLength + e2), r2 = this.bufferLength, i2 = this.firstDigit, o2 = 0, a2 = t3.length; o2 < a2; o2++) {
          var s2 = t3[o2], h2 = void 0;
          if (s2 >= 48 && s2 <= 57) h2 = 15 & s2;
          else {
            if (!(s2 >= 65 && s2 <= 70 || s2 >= 97 && s2 <= 102)) {
              if (62 === s2) {
                this.eof = true;
                break;
              }
              continue;
            }
            h2 = 9 + (15 & s2);
          }
          i2 < 0 ? i2 = h2 : (n3[r2++] = i2 << 4 | h2, i2 = -1);
        }
        i2 >= 0 && this.eof && (n3[r2++] = i2 << 4, i2 = -1), this.firstDigit = i2, this.bufferLength = r2;
      } else this.eof = true;
    }, n2;
  })(gh);
  var bh = new Int32Array([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
  var wh = new Int32Array([3, 4, 5, 6, 7, 8, 9, 10, 65547, 65549, 65551, 65553, 131091, 131095, 131099, 131103, 196643, 196651, 196659, 196667, 262211, 262227, 262243, 262259, 327811, 327843, 327875, 327907, 258, 258, 258]);
  var xh = new Int32Array([1, 2, 3, 4, 65541, 65543, 131081, 131085, 196625, 196633, 262177, 262193, 327745, 327777, 393345, 393409, 459009, 459137, 524801, 525057, 590849, 591361, 657409, 658433, 724993, 727041, 794625, 798721, 868353, 876545]);
  var kh = [new Int32Array([459008, 524368, 524304, 524568, 459024, 524400, 524336, 590016, 459016, 524384, 524320, 589984, 524288, 524416, 524352, 590048, 459012, 524376, 524312, 589968, 459028, 524408, 524344, 590032, 459020, 524392, 524328, 59e4, 524296, 524424, 524360, 590064, 459010, 524372, 524308, 524572, 459026, 524404, 524340, 590024, 459018, 524388, 524324, 589992, 524292, 524420, 524356, 590056, 459014, 524380, 524316, 589976, 459030, 524412, 524348, 590040, 459022, 524396, 524332, 590008, 524300, 524428, 524364, 590072, 459009, 524370, 524306, 524570, 459025, 524402, 524338, 590020, 459017, 524386, 524322, 589988, 524290, 524418, 524354, 590052, 459013, 524378, 524314, 589972, 459029, 524410, 524346, 590036, 459021, 524394, 524330, 590004, 524298, 524426, 524362, 590068, 459011, 524374, 524310, 524574, 459027, 524406, 524342, 590028, 459019, 524390, 524326, 589996, 524294, 524422, 524358, 590060, 459015, 524382, 524318, 589980, 459031, 524414, 524350, 590044, 459023, 524398, 524334, 590012, 524302, 524430, 524366, 590076, 459008, 524369, 524305, 524569, 459024, 524401, 524337, 590018, 459016, 524385, 524321, 589986, 524289, 524417, 524353, 590050, 459012, 524377, 524313, 589970, 459028, 524409, 524345, 590034, 459020, 524393, 524329, 590002, 524297, 524425, 524361, 590066, 459010, 524373, 524309, 524573, 459026, 524405, 524341, 590026, 459018, 524389, 524325, 589994, 524293, 524421, 524357, 590058, 459014, 524381, 524317, 589978, 459030, 524413, 524349, 590042, 459022, 524397, 524333, 590010, 524301, 524429, 524365, 590074, 459009, 524371, 524307, 524571, 459025, 524403, 524339, 590022, 459017, 524387, 524323, 589990, 524291, 524419, 524355, 590054, 459013, 524379, 524315, 589974, 459029, 524411, 524347, 590038, 459021, 524395, 524331, 590006, 524299, 524427, 524363, 590070, 459011, 524375, 524311, 524575, 459027, 524407, 524343, 590030, 459019, 524391, 524327, 589998, 524295, 524423, 524359, 590062, 459015, 524383, 524319, 589982, 459031, 524415, 524351, 590046, 459023, 524399, 524335, 590014, 524303, 524431, 524367, 590078, 459008, 524368, 524304, 524568, 459024, 524400, 524336, 590017, 459016, 524384, 524320, 589985, 524288, 524416, 524352, 590049, 459012, 524376, 524312, 589969, 459028, 524408, 524344, 590033, 459020, 524392, 524328, 590001, 524296, 524424, 524360, 590065, 459010, 524372, 524308, 524572, 459026, 524404, 524340, 590025, 459018, 524388, 524324, 589993, 524292, 524420, 524356, 590057, 459014, 524380, 524316, 589977, 459030, 524412, 524348, 590041, 459022, 524396, 524332, 590009, 524300, 524428, 524364, 590073, 459009, 524370, 524306, 524570, 459025, 524402, 524338, 590021, 459017, 524386, 524322, 589989, 524290, 524418, 524354, 590053, 459013, 524378, 524314, 589973, 459029, 524410, 524346, 590037, 459021, 524394, 524330, 590005, 524298, 524426, 524362, 590069, 459011, 524374, 524310, 524574, 459027, 524406, 524342, 590029, 459019, 524390, 524326, 589997, 524294, 524422, 524358, 590061, 459015, 524382, 524318, 589981, 459031, 524414, 524350, 590045, 459023, 524398, 524334, 590013, 524302, 524430, 524366, 590077, 459008, 524369, 524305, 524569, 459024, 524401, 524337, 590019, 459016, 524385, 524321, 589987, 524289, 524417, 524353, 590051, 459012, 524377, 524313, 589971, 459028, 524409, 524345, 590035, 459020, 524393, 524329, 590003, 524297, 524425, 524361, 590067, 459010, 524373, 524309, 524573, 459026, 524405, 524341, 590027, 459018, 524389, 524325, 589995, 524293, 524421, 524357, 590059, 459014, 524381, 524317, 589979, 459030, 524413, 524349, 590043, 459022, 524397, 524333, 590011, 524301, 524429, 524365, 590075, 459009, 524371, 524307, 524571, 459025, 524403, 524339, 590023, 459017, 524387, 524323, 589991, 524291, 524419, 524355, 590055, 459013, 524379, 524315, 589975, 459029, 524411, 524347, 590039, 459021, 524395, 524331, 590007, 524299, 524427, 524363, 590071, 459011, 524375, 524311, 524575, 459027, 524407, 524343, 590031, 459019, 524391, 524327, 589999, 524295, 524423, 524359, 590063, 459015, 524383, 524319, 589983, 459031, 524415, 524351, 590047, 459023, 524399, 524335, 590015, 524303, 524431, 524367, 590079]), 9];
  var Sh = [new Int32Array([327680, 327696, 327688, 327704, 327684, 327700, 327692, 327708, 327682, 327698, 327690, 327706, 327686, 327702, 327694, 0, 327681, 327697, 327689, 327705, 327685, 327701, 327693, 327709, 327683, 327699, 327691, 327707, 327687, 327703, 327695, 0]), 5];
  var Fh = (function(t2) {
    function n2(e2, n3) {
      var r2 = t2.call(this, n3) || this;
      r2.stream = e2;
      var i2 = e2.getByte(), o2 = e2.getByte();
      if (-1 === i2 || -1 === o2) throw new Error("Invalid header in flate stream: " + i2 + ", " + o2);
      if (8 != (15 & i2)) throw new Error("Unknown compression method in flate stream: " + i2 + ", " + o2);
      if (((i2 << 8) + o2) % 31 != 0) throw new Error("Bad FCHECK in flate stream: " + i2 + ", " + o2);
      if (32 & o2) throw new Error("FDICT bit set in flate stream: " + i2 + ", " + o2);
      return r2.codeSize = 0, r2.codeBuf = 0, r2;
    }
    return e(n2, t2), n2.prototype.readBlock = function() {
      var t3, e2, n3 = this.stream, r2 = this.getBits(3);
      if (1 & r2 && (this.eof = true), 0 !== (r2 >>= 1)) {
        var i2, o2;
        if (1 === r2) i2 = kh, o2 = Sh;
        else {
          if (2 !== r2) throw new Error("Unknown block type in flate stream");
          var a2 = this.getBits(5) + 257, s2 = this.getBits(5) + 1, h2 = this.getBits(4) + 4, l2 = new Uint8Array(bh.length), u2 = void 0;
          for (u2 = 0; u2 < h2; ++u2) l2[bh[u2]] = this.getBits(3);
          var c2 = this.generateHuffmanTable(l2);
          e2 = 0, u2 = 0;
          for (var d2 = a2 + s2, f2 = new Uint8Array(d2), p2 = void 0, g2 = void 0, v2 = void 0; u2 < d2; ) {
            var y2 = this.getCode(c2);
            if (16 === y2) p2 = 2, g2 = 3, v2 = e2;
            else if (17 === y2) p2 = 3, g2 = 3, v2 = e2 = 0;
            else {
              if (18 !== y2) {
                f2[u2++] = e2 = y2;
                continue;
              }
              p2 = 7, g2 = 11, v2 = e2 = 0;
            }
            for (var m2 = this.getBits(p2) + g2; m2-- > 0; ) f2[u2++] = v2;
          }
          i2 = this.generateHuffmanTable(f2.subarray(0, a2)), o2 = this.generateHuffmanTable(f2.subarray(a2, d2));
        }
        for (var b2 = (t3 = this.buffer) ? t3.length : 0, w2 = this.bufferLength; ; ) {
          var x2 = this.getCode(i2);
          if (x2 < 256) w2 + 1 >= b2 && (b2 = (t3 = this.ensureBuffer(w2 + 1)).length), t3[w2++] = x2;
          else {
            if (256 === x2) return void (this.bufferLength = w2);
            var k = (x2 = wh[x2 -= 257]) >> 16;
            k > 0 && (k = this.getBits(k)), e2 = (65535 & x2) + k, x2 = this.getCode(o2), (k = (x2 = xh[x2]) >> 16) > 0 && (k = this.getBits(k));
            var S2 = (65535 & x2) + k;
            w2 + e2 >= b2 && (b2 = (t3 = this.ensureBuffer(w2 + e2)).length);
            for (var F2 = 0; F2 < e2; ++F2, ++w2) t3[w2] = t3[w2 - S2];
          }
        }
      } else {
        var C2 = void 0;
        if (-1 === (C2 = n3.getByte())) throw new Error("Bad block header in flate stream");
        var A = C2;
        if (-1 === (C2 = n3.getByte())) throw new Error("Bad block header in flate stream");
        if (A |= C2 << 8, -1 === (C2 = n3.getByte())) throw new Error("Bad block header in flate stream");
        var z2 = C2;
        if (-1 === (C2 = n3.getByte())) throw new Error("Bad block header in flate stream");
        if ((z2 |= C2 << 8) !== (65535 & ~A) && (0 !== A || 0 !== z2)) throw new Error("Bad uncompressed block length in flate stream");
        this.codeBuf = 0, this.codeSize = 0;
        var T2 = this.bufferLength;
        t3 = this.ensureBuffer(T2 + A);
        var O2 = T2 + A;
        if (this.bufferLength = O2, 0 === A) -1 === n3.peekByte() && (this.eof = true);
        else for (var R2 = T2; R2 < O2; ++R2) {
          if (-1 === (C2 = n3.getByte())) {
            this.eof = true;
            break;
          }
          t3[R2] = C2;
        }
      }
    }, n2.prototype.getBits = function(t3) {
      for (var e2, n3 = this.stream, r2 = this.codeSize, i2 = this.codeBuf; r2 < t3; ) {
        if (-1 === (e2 = n3.getByte())) throw new Error("Bad encoding in flate stream");
        i2 |= e2 << r2, r2 += 8;
      }
      return e2 = i2 & (1 << t3) - 1, this.codeBuf = i2 >> t3, this.codeSize = r2 -= t3, e2;
    }, n2.prototype.getCode = function(t3) {
      for (var e2, n3 = this.stream, r2 = t3[0], i2 = t3[1], o2 = this.codeSize, a2 = this.codeBuf; o2 < i2 && -1 !== (e2 = n3.getByte()); ) a2 |= e2 << o2, o2 += 8;
      var s2 = r2[a2 & (1 << i2) - 1];
      "number" == typeof r2 && console.log("FLATE:", s2);
      var h2 = s2 >> 16, l2 = 65535 & s2;
      if (h2 < 1 || o2 < h2) throw new Error("Bad encoding in flate stream");
      return this.codeBuf = a2 >> h2, this.codeSize = o2 - h2, l2;
    }, n2.prototype.generateHuffmanTable = function(t3) {
      var e2, n3 = t3.length, r2 = 0;
      for (e2 = 0; e2 < n3; ++e2) t3[e2] > r2 && (r2 = t3[e2]);
      for (var i2 = 1 << r2, o2 = new Int32Array(i2), a2 = 1, s2 = 0, h2 = 2; a2 <= r2; ++a2, s2 <<= 1, h2 <<= 1) for (var l2 = 0; l2 < n3; ++l2) if (t3[l2] === a2) {
        var u2 = 0, c2 = s2;
        for (e2 = 0; e2 < a2; ++e2) u2 = u2 << 1 | 1 & c2, c2 >>= 1;
        for (e2 = u2; e2 < i2; e2 += h2) o2[e2] = a2 << 16 | l2;
        ++s2;
      }
      return [o2, r2];
    }, n2;
  })(gh);
  var Ch = (function(t2) {
    function n2(e2, n3, r2) {
      var i2 = t2.call(this, n3) || this;
      i2.stream = e2, i2.cachedData = 0, i2.bitsCached = 0;
      for (var o2 = { earlyChange: r2, codeLength: 9, nextCode: 258, dictionaryValues: new Uint8Array(4096), dictionaryLengths: new Uint16Array(4096), dictionaryPrevCodes: new Uint16Array(4096), currentSequence: new Uint8Array(4096), currentSequenceLength: 0 }, a2 = 0; a2 < 256; ++a2) o2.dictionaryValues[a2] = a2, o2.dictionaryLengths[a2] = 1;
      return i2.lzwState = o2, i2;
    }
    return e(n2, t2), n2.prototype.readBlock = function() {
      var t3, e2, n3, r2 = 1024, i2 = this.lzwState;
      if (i2) {
        var o2 = i2.earlyChange, a2 = i2.nextCode, s2 = i2.dictionaryValues, h2 = i2.dictionaryLengths, l2 = i2.dictionaryPrevCodes, u2 = i2.codeLength, c2 = i2.prevCode, d2 = i2.currentSequence, f2 = i2.currentSequenceLength, p2 = 0, g2 = this.bufferLength, v2 = this.ensureBuffer(this.bufferLength + r2);
        for (t3 = 0; t3 < 512; t3++) {
          var y2 = this.readBits(u2), m2 = f2 > 0;
          if (!y2 || y2 < 256) d2[0] = y2, f2 = 1;
          else {
            if (!(y2 >= 258)) {
              if (256 === y2) {
                u2 = 9, a2 = 258, f2 = 0;
                continue;
              }
              this.eof = true, delete this.lzwState;
              break;
            }
            if (y2 < a2) for (e2 = (f2 = h2[y2]) - 1, n3 = y2; e2 >= 0; e2--) d2[e2] = s2[n3], n3 = l2[n3];
            else d2[f2++] = d2[0];
          }
          if (m2 && (l2[a2] = c2, h2[a2] = h2[c2] + 1, s2[a2] = d2[0], u2 = ++a2 + o2 & a2 + o2 - 1 ? u2 : 0 | Math.min(Math.log(a2 + o2) / 0.6931471805599453 + 1, 12)), c2 = y2, r2 < (p2 += f2)) {
            do {
              r2 += 512;
            } while (r2 < p2);
            v2 = this.ensureBuffer(this.bufferLength + r2);
          }
          for (e2 = 0; e2 < f2; e2++) v2[g2++] = d2[e2];
        }
        i2.nextCode = a2, i2.codeLength = u2, i2.prevCode = c2, i2.currentSequenceLength = f2, this.bufferLength = g2;
      }
    }, n2.prototype.readBits = function(t3) {
      for (var e2 = this.bitsCached, n3 = this.cachedData; e2 < t3; ) {
        var r2 = this.stream.getByte();
        if (-1 === r2) return this.eof = true, null;
        n3 = n3 << 8 | r2, e2 += 8;
      }
      return this.bitsCached = e2 -= t3, this.cachedData = n3, n3 >>> e2 & (1 << t3) - 1;
    }, n2;
  })(gh);
  var Ah = (function(t2) {
    function n2(e2, n3) {
      var r2 = t2.call(this, n3) || this;
      return r2.stream = e2, r2;
    }
    return e(n2, t2), n2.prototype.readBlock = function() {
      var t3 = this.stream.getBytes(2);
      if (!t3 || t3.length < 2 || 128 === t3[0]) this.eof = true;
      else {
        var e2, n3 = this.bufferLength, r2 = t3[0];
        if (r2 < 128) {
          if ((e2 = this.ensureBuffer(n3 + r2 + 1))[n3++] = t3[1], r2 > 0) {
            var i2 = this.stream.getBytes(r2);
            e2.set(i2, n3), n3 += r2;
          }
        } else {
          r2 = 257 - r2;
          var o2 = t3[1];
          e2 = this.ensureBuffer(n3 + r2 + 1);
          for (var a2 = 0; a2 < r2; a2++) e2[n3++] = o2;
        }
        this.bufferLength = n3;
      }
    }, n2;
  })(gh);
  var zh = function(t2, e2, n2) {
    if (e2 === Co.of("FlateDecode")) return new Fh(t2);
    if (e2 === Co.of("LZWDecode")) {
      var r2 = 1;
      if (n2 instanceof zo) {
        var i2 = n2.lookup(Co.of("EarlyChange"));
        i2 instanceof po && (r2 = i2.asNumber());
      }
      return new Ch(t2, void 0, r2);
    }
    if (e2 === Co.of("ASCII85Decode")) return new yh(t2);
    if (e2 === Co.of("ASCIIHexDecode")) return new mh(t2);
    if (e2 === Co.of("RunLengthDecode")) return new Ah(t2);
    throw new Zn(e2.asString());
  };
  var Th = function(t2) {
    var e2 = t2.dict, n2 = t2.contents, r2 = new fh(n2), i2 = e2.lookup(Co.of("Filter")), o2 = e2.lookup(Co.of("DecodeParms"));
    if (i2 instanceof Co) r2 = zh(r2, i2, o2);
    else if (i2 instanceof go) for (var a2 = 0, s2 = i2.size(); a2 < s2; a2++) r2 = zh(r2, i2.lookup(a2, Co), o2 && o2.lookupMaybe(a2, zo));
    else if (i2) throw new Xn([Co, go], i2);
    return r2;
  };
  var Oh = (function() {
    function t2(t3, e2, n2) {
      this.page = t3;
      var r2 = null != e2 ? e2 : (function(t4) {
        var e3 = t4.MediaBox();
        return { left: 0, bottom: 0, right: e3.lookup(2, po).asNumber() - e3.lookup(0, po).asNumber(), top: e3.lookup(3, po).asNumber() - e3.lookup(1, po).asNumber() };
      })(t3);
      this.width = r2.right - r2.left, this.height = r2.top - r2.bottom, this.boundingBox = r2, this.transformationMatrix = null != n2 ? n2 : (function(t4) {
        return [1, 0, 0, 1, -t4.left, -t4.bottom];
      })(r2);
    }
    return t2.for = function(e2, n2, o2) {
      return r(this, void 0, void 0, (function() {
        return i(this, (function(r2) {
          return [2, new t2(e2, n2, o2)];
        }));
      }));
    }, t2.prototype.embedIntoContext = function(t3, e2) {
      return r(this, void 0, void 0, (function() {
        var n2, r2, o2, a2, s2, h2, l2, u2, c2, d2;
        return i(this, (function(i2) {
          if (n2 = this.page.normalizedEntries(), r2 = n2.Contents, o2 = n2.Resources, !r2) throw new Qn();
          return a2 = this.decodeContents(r2), s2 = this.boundingBox, h2 = s2.left, l2 = s2.bottom, u2 = s2.right, c2 = s2.top, d2 = t3.flateStream(a2, { Type: "XObject", Subtype: "Form", FormType: 1, BBox: [h2, l2, u2, c2], Matrix: this.transformationMatrix, Resources: o2 }), e2 ? (t3.assign(e2, d2), [2, e2]) : [2, t3.register(d2)];
        }));
      }));
    }, t2.prototype.decodeContents = function(t3) {
      for (var e2 = Uint8Array.of(wr.Newline), n2 = [], r2 = 0, i2 = t3.size(); r2 < i2; r2++) {
        var o2 = t3.lookup(r2, To), a2 = void 0;
        if (o2 instanceof Oo) a2 = Th(o2).decode();
        else {
          if (!(o2 instanceof Io)) throw new $n(o2);
          a2 = o2.getUnencodedContents();
        }
        n2.push(a2, e2);
      }
      return M.apply(void 0, n2);
    }, t2;
  })();
  var Rh = function(t2, e2) {
    if (void 0 !== t2) return e2[t2];
  };
  !(function(t2) {
    t2.UseNone = "UseNone", t2.UseOutlines = "UseOutlines", t2.UseThumbs = "UseThumbs", t2.UseOC = "UseOC";
  })(sh || (sh = {})), (function(t2) {
    t2.L2R = "L2R", t2.R2L = "R2L";
  })(hh || (hh = {})), (function(t2) {
    t2.None = "None", t2.AppDefault = "AppDefault";
  })(lh || (lh = {})), (function(t2) {
    t2.Simplex = "Simplex", t2.DuplexFlipShortEdge = "DuplexFlipShortEdge", t2.DuplexFlipLongEdge = "DuplexFlipLongEdge";
  })(uh || (uh = {}));
  var Bh;
  var Nh;
  var Ph;
  var Dh;
  var jh = (function() {
    function t2(t3) {
      this.dict = t3;
    }
    return t2.prototype.lookupBool = function(t3) {
      var e2 = this.dict.lookup(Co.of(t3));
      if (e2 instanceof yo) return e2;
    }, t2.prototype.lookupName = function(t3) {
      var e2 = this.dict.lookup(Co.of(t3));
      if (e2 instanceof Co) return e2;
    }, t2.prototype.HideToolbar = function() {
      return this.lookupBool("HideToolbar");
    }, t2.prototype.HideMenubar = function() {
      return this.lookupBool("HideMenubar");
    }, t2.prototype.HideWindowUI = function() {
      return this.lookupBool("HideWindowUI");
    }, t2.prototype.FitWindow = function() {
      return this.lookupBool("FitWindow");
    }, t2.prototype.CenterWindow = function() {
      return this.lookupBool("CenterWindow");
    }, t2.prototype.DisplayDocTitle = function() {
      return this.lookupBool("DisplayDocTitle");
    }, t2.prototype.NonFullScreenPageMode = function() {
      return this.lookupName("NonFullScreenPageMode");
    }, t2.prototype.Direction = function() {
      return this.lookupName("Direction");
    }, t2.prototype.PrintScaling = function() {
      return this.lookupName("PrintScaling");
    }, t2.prototype.Duplex = function() {
      return this.lookupName("Duplex");
    }, t2.prototype.PickTrayByPDFSize = function() {
      return this.lookupBool("PickTrayByPDFSize");
    }, t2.prototype.PrintPageRange = function() {
      var t3 = this.dict.lookup(Co.of("PrintPageRange"));
      if (t3 instanceof go) return t3;
    }, t2.prototype.NumCopies = function() {
      var t3 = this.dict.lookup(Co.of("NumCopies"));
      if (t3 instanceof po) return t3;
    }, t2.prototype.getHideToolbar = function() {
      var t3, e2;
      return null !== (e2 = null === (t3 = this.HideToolbar()) || void 0 === t3 ? void 0 : t3.asBoolean()) && void 0 !== e2 && e2;
    }, t2.prototype.getHideMenubar = function() {
      var t3, e2;
      return null !== (e2 = null === (t3 = this.HideMenubar()) || void 0 === t3 ? void 0 : t3.asBoolean()) && void 0 !== e2 && e2;
    }, t2.prototype.getHideWindowUI = function() {
      var t3, e2;
      return null !== (e2 = null === (t3 = this.HideWindowUI()) || void 0 === t3 ? void 0 : t3.asBoolean()) && void 0 !== e2 && e2;
    }, t2.prototype.getFitWindow = function() {
      var t3, e2;
      return null !== (e2 = null === (t3 = this.FitWindow()) || void 0 === t3 ? void 0 : t3.asBoolean()) && void 0 !== e2 && e2;
    }, t2.prototype.getCenterWindow = function() {
      var t3, e2;
      return null !== (e2 = null === (t3 = this.CenterWindow()) || void 0 === t3 ? void 0 : t3.asBoolean()) && void 0 !== e2 && e2;
    }, t2.prototype.getDisplayDocTitle = function() {
      var t3, e2;
      return null !== (e2 = null === (t3 = this.DisplayDocTitle()) || void 0 === t3 ? void 0 : t3.asBoolean()) && void 0 !== e2 && e2;
    }, t2.prototype.getNonFullScreenPageMode = function() {
      var t3, e2, n2 = null === (t3 = this.NonFullScreenPageMode()) || void 0 === t3 ? void 0 : t3.decodeText();
      return null !== (e2 = Rh(n2, sh)) && void 0 !== e2 ? e2 : sh.UseNone;
    }, t2.prototype.getReadingDirection = function() {
      var t3, e2, n2 = null === (t3 = this.Direction()) || void 0 === t3 ? void 0 : t3.decodeText();
      return null !== (e2 = Rh(n2, hh)) && void 0 !== e2 ? e2 : hh.L2R;
    }, t2.prototype.getPrintScaling = function() {
      var t3, e2, n2 = null === (t3 = this.PrintScaling()) || void 0 === t3 ? void 0 : t3.decodeText();
      return null !== (e2 = Rh(n2, lh)) && void 0 !== e2 ? e2 : lh.AppDefault;
    }, t2.prototype.getDuplex = function() {
      var t3, e2 = null === (t3 = this.Duplex()) || void 0 === t3 ? void 0 : t3.decodeText();
      return Rh(e2, uh);
    }, t2.prototype.getPickTrayByPDFSize = function() {
      var t3;
      return null === (t3 = this.PickTrayByPDFSize()) || void 0 === t3 ? void 0 : t3.asBoolean();
    }, t2.prototype.getPrintPageRange = function() {
      var t3 = this.PrintPageRange();
      if (!t3) return [];
      for (var e2 = [], n2 = 0; n2 < t3.size(); n2 += 2) {
        var r2 = t3.lookup(n2, po).asNumber(), i2 = t3.lookup(n2 + 1, po).asNumber();
        e2.push({ start: r2, end: i2 });
      }
      return e2;
    }, t2.prototype.getNumCopies = function() {
      var t3, e2;
      return null !== (e2 = null === (t3 = this.NumCopies()) || void 0 === t3 ? void 0 : t3.asNumber()) && void 0 !== e2 ? e2 : 1;
    }, t2.prototype.setHideToolbar = function(t3) {
      var e2 = this.dict.context.obj(t3);
      this.dict.set(Co.of("HideToolbar"), e2);
    }, t2.prototype.setHideMenubar = function(t3) {
      var e2 = this.dict.context.obj(t3);
      this.dict.set(Co.of("HideMenubar"), e2);
    }, t2.prototype.setHideWindowUI = function(t3) {
      var e2 = this.dict.context.obj(t3);
      this.dict.set(Co.of("HideWindowUI"), e2);
    }, t2.prototype.setFitWindow = function(t3) {
      var e2 = this.dict.context.obj(t3);
      this.dict.set(Co.of("FitWindow"), e2);
    }, t2.prototype.setCenterWindow = function(t3) {
      var e2 = this.dict.context.obj(t3);
      this.dict.set(Co.of("CenterWindow"), e2);
    }, t2.prototype.setDisplayDocTitle = function(t3) {
      var e2 = this.dict.context.obj(t3);
      this.dict.set(Co.of("DisplayDocTitle"), e2);
    }, t2.prototype.setNonFullScreenPageMode = function(t3) {
      zn(t3, "nonFullScreenPageMode", sh);
      var e2 = Co.of(t3);
      this.dict.set(Co.of("NonFullScreenPageMode"), e2);
    }, t2.prototype.setReadingDirection = function(t3) {
      zn(t3, "readingDirection", hh);
      var e2 = Co.of(t3);
      this.dict.set(Co.of("Direction"), e2);
    }, t2.prototype.setPrintScaling = function(t3) {
      zn(t3, "printScaling", lh);
      var e2 = Co.of(t3);
      this.dict.set(Co.of("PrintScaling"), e2);
    }, t2.prototype.setDuplex = function(t3) {
      zn(t3, "duplex", uh);
      var e2 = Co.of(t3);
      this.dict.set(Co.of("Duplex"), e2);
    }, t2.prototype.setPickTrayByPDFSize = function(t3) {
      var e2 = this.dict.context.obj(t3);
      this.dict.set(Co.of("PickTrayByPDFSize"), e2);
    }, t2.prototype.setPrintPageRange = function(t3) {
      Array.isArray(t3) || (t3 = [t3]);
      for (var e2 = [], n2 = 0, r2 = t3.length; n2 < r2; n2++) e2.push(t3[n2].start), e2.push(t3[n2].end);
      jn(e2, "printPageRange", ["number"]);
      var i2 = this.dict.context.obj(e2);
      this.dict.set(Co.of("PrintPageRange"), i2);
    }, t2.prototype.setNumCopies = function(t3) {
      En(t3, "numCopies", 1, Number.MAX_VALUE), Un(t3, "numCopies");
      var e2 = this.dict.context.obj(t3);
      this.dict.set(Co.of("NumCopies"), e2);
    }, t2.fromDict = function(e2) {
      return new t2(e2);
    }, t2.create = function(e2) {
      return new t2(e2.obj({}));
    }, t2;
  })();
  var Eh = /\/([^\0\t\n\f\r\ ]+)[\0\t\n\f\r\ ]*(\d*\.\d+|\d+)?[\0\t\n\f\r\ ]+Tf/;
  var Ih = (function() {
    function t2(t3, e2) {
      this.dict = t3, this.ref = e2;
    }
    return t2.prototype.T = function() {
      return this.dict.lookupMaybe(Co.of("T"), ia, Qo);
    }, t2.prototype.Ff = function() {
      var t3 = this.getInheritableAttribute(Co.of("Ff"));
      return this.dict.context.lookupMaybe(t3, po);
    }, t2.prototype.V = function() {
      var t3 = this.getInheritableAttribute(Co.of("V"));
      return this.dict.context.lookup(t3);
    }, t2.prototype.Kids = function() {
      return this.dict.lookupMaybe(Co.of("Kids"), go);
    }, t2.prototype.DA = function() {
      var t3 = this.dict.lookup(Co.of("DA"));
      if (t3 instanceof ia || t3 instanceof Qo) return t3;
    }, t2.prototype.setKids = function(t3) {
      this.dict.set(Co.of("Kids"), this.dict.context.obj(t3));
    }, t2.prototype.getParent = function() {
      var e2 = this.dict.get(Co.of("Parent"));
      if (e2 instanceof No) return new t2(this.dict.lookup(Co.of("Parent"), zo), e2);
    }, t2.prototype.setParent = function(t3) {
      t3 ? this.dict.set(Co.of("Parent"), t3) : this.dict.delete(Co.of("Parent"));
    }, t2.prototype.getFullyQualifiedName = function() {
      var t3 = this.getParent();
      return t3 ? t3.getFullyQualifiedName() + "." + this.getPartialName() : this.getPartialName();
    }, t2.prototype.getPartialName = function() {
      var t3;
      return null === (t3 = this.T()) || void 0 === t3 ? void 0 : t3.decodeText();
    }, t2.prototype.setPartialName = function(t3) {
      t3 ? this.dict.set(Co.of("T"), Qo.fromText(t3)) : this.dict.delete(Co.of("T"));
    }, t2.prototype.setDefaultAppearance = function(t3) {
      this.dict.set(Co.of("DA"), ia.of(t3));
    }, t2.prototype.getDefaultAppearance = function() {
      var t3 = this.DA();
      return t3 instanceof Qo ? t3.decodeText() : null == t3 ? void 0 : t3.asString();
    }, t2.prototype.setFontSize = function(t3) {
      var e2, n2 = null !== (e2 = this.getFullyQualifiedName()) && void 0 !== e2 ? e2 : "", r2 = this.getDefaultAppearance();
      if (!r2) throw new hr(n2);
      var i2 = j(r2, Eh);
      if (!i2.match) throw new lr(n2);
      var o2 = r2.slice(0, i2.pos - i2.match[0].length), a2 = i2.pos <= r2.length ? r2.slice(i2.pos) : "", s2 = o2 + " /" + i2.match[1] + " " + t3 + " Tf " + a2;
      this.setDefaultAppearance(s2);
    }, t2.prototype.getFlags = function() {
      var t3, e2;
      return null !== (e2 = null === (t3 = this.Ff()) || void 0 === t3 ? void 0 : t3.asNumber()) && void 0 !== e2 ? e2 : 0;
    }, t2.prototype.setFlags = function(t3) {
      this.dict.set(Co.of("Ff"), po.of(t3));
    }, t2.prototype.hasFlag = function(t3) {
      return 0 != (this.getFlags() & t3);
    }, t2.prototype.setFlag = function(t3) {
      var e2 = this.getFlags();
      this.setFlags(e2 | t3);
    }, t2.prototype.clearFlag = function(t3) {
      var e2 = this.getFlags();
      this.setFlags(e2 & ~t3);
    }, t2.prototype.setFlagTo = function(t3, e2) {
      e2 ? this.setFlag(t3) : this.clearFlag(t3);
    }, t2.prototype.getInheritableAttribute = function(t3) {
      var e2;
      return this.ascend((function(n2) {
        e2 || (e2 = n2.dict.get(t3));
      })), e2;
    }, t2.prototype.ascend = function(t3) {
      t3(this);
      var e2 = this.getParent();
      e2 && e2.ascend(t3);
    }, t2;
  })();
  var Mh = (function() {
    function t2(t3) {
      this.dict = t3;
    }
    return t2.prototype.W = function() {
      var t3 = this.dict.lookup(Co.of("W"));
      if (t3 instanceof po) return t3;
    }, t2.prototype.getWidth = function() {
      var t3, e2;
      return null !== (e2 = null === (t3 = this.W()) || void 0 === t3 ? void 0 : t3.asNumber()) && void 0 !== e2 ? e2 : 1;
    }, t2.prototype.setWidth = function(t3) {
      var e2 = this.dict.context.obj(t3);
      this.dict.set(Co.of("W"), e2);
    }, t2.fromDict = function(e2) {
      return new t2(e2);
    }, t2;
  })();
  var Uh = (function() {
    function t2(t3) {
      this.dict = t3;
    }
    return t2.prototype.Rect = function() {
      return this.dict.lookup(Co.of("Rect"), go);
    }, t2.prototype.AP = function() {
      return this.dict.lookupMaybe(Co.of("AP"), zo);
    }, t2.prototype.F = function() {
      var t3 = this.dict.lookup(Co.of("F"));
      return this.dict.context.lookupMaybe(t3, po);
    }, t2.prototype.getRectangle = function() {
      var t3, e2 = this.Rect();
      return null !== (t3 = null == e2 ? void 0 : e2.asRectangle()) && void 0 !== t3 ? t3 : { x: 0, y: 0, width: 0, height: 0 };
    }, t2.prototype.setRectangle = function(t3) {
      var e2 = t3.x, n2 = t3.y, r2 = t3.width, i2 = t3.height, o2 = this.dict.context.obj([e2, n2, e2 + r2, n2 + i2]);
      this.dict.set(Co.of("Rect"), o2);
    }, t2.prototype.getAppearanceState = function() {
      var t3 = this.dict.lookup(Co.of("AS"));
      if (t3 instanceof Co) return t3;
    }, t2.prototype.setAppearanceState = function(t3) {
      this.dict.set(Co.of("AS"), t3);
    }, t2.prototype.setAppearances = function(t3) {
      this.dict.set(Co.of("AP"), t3);
    }, t2.prototype.ensureAP = function() {
      var t3 = this.AP();
      return t3 || (t3 = this.dict.context.obj({}), this.dict.set(Co.of("AP"), t3)), t3;
    }, t2.prototype.getNormalAppearance = function() {
      var t3 = this.ensureAP().get(Co.of("N"));
      if (t3 instanceof No || t3 instanceof zo) return t3;
      throw new Error("Unexpected N type: " + (null == t3 ? void 0 : t3.constructor.name));
    }, t2.prototype.setNormalAppearance = function(t3) {
      this.ensureAP().set(Co.of("N"), t3);
    }, t2.prototype.setRolloverAppearance = function(t3) {
      this.ensureAP().set(Co.of("R"), t3);
    }, t2.prototype.setDownAppearance = function(t3) {
      this.ensureAP().set(Co.of("D"), t3);
    }, t2.prototype.removeRolloverAppearance = function() {
      var t3 = this.AP();
      null == t3 || t3.delete(Co.of("R"));
    }, t2.prototype.removeDownAppearance = function() {
      var t3 = this.AP();
      null == t3 || t3.delete(Co.of("D"));
    }, t2.prototype.getAppearances = function() {
      var t3 = this.AP();
      if (t3) return { normal: t3.lookup(Co.of("N"), zo, To), rollover: t3.lookupMaybe(Co.of("R"), zo, To), down: t3.lookupMaybe(Co.of("D"), zo, To) };
    }, t2.prototype.getFlags = function() {
      var t3, e2;
      return null !== (e2 = null === (t3 = this.F()) || void 0 === t3 ? void 0 : t3.asNumber()) && void 0 !== e2 ? e2 : 0;
    }, t2.prototype.setFlags = function(t3) {
      this.dict.set(Co.of("F"), po.of(t3));
    }, t2.prototype.hasFlag = function(t3) {
      return 0 != (this.getFlags() & t3);
    }, t2.prototype.setFlag = function(t3) {
      var e2 = this.getFlags();
      this.setFlags(e2 | t3);
    }, t2.prototype.clearFlag = function(t3) {
      var e2 = this.getFlags();
      this.setFlags(e2 & ~t3);
    }, t2.prototype.setFlagTo = function(t3, e2) {
      e2 ? this.setFlag(t3) : this.clearFlag(t3);
    }, t2.fromDict = function(e2) {
      return new t2(e2);
    }, t2;
  })();
  var Vh = (function() {
    function t2(t3) {
      this.dict = t3;
    }
    return t2.prototype.R = function() {
      var t3 = this.dict.lookup(Co.of("R"));
      if (t3 instanceof po) return t3;
    }, t2.prototype.BC = function() {
      var t3 = this.dict.lookup(Co.of("BC"));
      if (t3 instanceof go) return t3;
    }, t2.prototype.BG = function() {
      var t3 = this.dict.lookup(Co.of("BG"));
      if (t3 instanceof go) return t3;
    }, t2.prototype.CA = function() {
      var t3 = this.dict.lookup(Co.of("CA"));
      if (t3 instanceof Qo || t3 instanceof ia) return t3;
    }, t2.prototype.RC = function() {
      var t3 = this.dict.lookup(Co.of("RC"));
      if (t3 instanceof Qo || t3 instanceof ia) return t3;
    }, t2.prototype.AC = function() {
      var t3 = this.dict.lookup(Co.of("AC"));
      if (t3 instanceof Qo || t3 instanceof ia) return t3;
    }, t2.prototype.getRotation = function() {
      var t3;
      return null === (t3 = this.R()) || void 0 === t3 ? void 0 : t3.asNumber();
    }, t2.prototype.getBorderColor = function() {
      var t3 = this.BC();
      if (t3) {
        for (var e2 = [], n2 = 0, r2 = null == t3 ? void 0 : t3.size(); n2 < r2; n2++) {
          var i2 = t3.get(n2);
          i2 instanceof po && e2.push(i2.asNumber());
        }
        return e2;
      }
    }, t2.prototype.getBackgroundColor = function() {
      var t3 = this.BG();
      if (t3) {
        for (var e2 = [], n2 = 0, r2 = null == t3 ? void 0 : t3.size(); n2 < r2; n2++) {
          var i2 = t3.get(n2);
          i2 instanceof po && e2.push(i2.asNumber());
        }
        return e2;
      }
    }, t2.prototype.getCaptions = function() {
      var t3 = this.CA(), e2 = this.RC(), n2 = this.AC();
      return { normal: null == t3 ? void 0 : t3.decodeText(), rollover: null == e2 ? void 0 : e2.decodeText(), down: null == n2 ? void 0 : n2.decodeText() };
    }, t2.prototype.setRotation = function(t3) {
      var e2 = this.dict.context.obj(t3);
      this.dict.set(Co.of("R"), e2);
    }, t2.prototype.setBorderColor = function(t3) {
      var e2 = this.dict.context.obj(t3);
      this.dict.set(Co.of("BC"), e2);
    }, t2.prototype.setBackgroundColor = function(t3) {
      var e2 = this.dict.context.obj(t3);
      this.dict.set(Co.of("BG"), e2);
    }, t2.prototype.setCaptions = function(t3) {
      var e2 = Qo.fromText(t3.normal);
      if (this.dict.set(Co.of("CA"), e2), t3.rollover) {
        var n2 = Qo.fromText(t3.rollover);
        this.dict.set(Co.of("RC"), n2);
      } else this.dict.delete(Co.of("RC"));
      if (t3.down) {
        var r2 = Qo.fromText(t3.down);
        this.dict.set(Co.of("AC"), r2);
      } else this.dict.delete(Co.of("AC"));
    }, t2.fromDict = function(e2) {
      return new t2(e2);
    }, t2;
  })();
  var Wh = (function(t2) {
    function n2() {
      return null !== t2 && t2.apply(this, arguments) || this;
    }
    return e(n2, t2), n2.prototype.MK = function() {
      var t3 = this.dict.lookup(Co.of("MK"));
      if (t3 instanceof zo) return t3;
    }, n2.prototype.BS = function() {
      var t3 = this.dict.lookup(Co.of("BS"));
      if (t3 instanceof zo) return t3;
    }, n2.prototype.DA = function() {
      var t3 = this.dict.lookup(Co.of("DA"));
      if (t3 instanceof ia || t3 instanceof Qo) return t3;
    }, n2.prototype.P = function() {
      var t3 = this.dict.get(Co.of("P"));
      if (t3 instanceof No) return t3;
    }, n2.prototype.setP = function(t3) {
      this.dict.set(Co.of("P"), t3);
    }, n2.prototype.setDefaultAppearance = function(t3) {
      this.dict.set(Co.of("DA"), ia.of(t3));
    }, n2.prototype.getDefaultAppearance = function() {
      var t3 = this.DA();
      return t3 instanceof Qo ? t3.decodeText() : null == t3 ? void 0 : t3.asString();
    }, n2.prototype.getAppearanceCharacteristics = function() {
      var t3 = this.MK();
      if (t3) return Vh.fromDict(t3);
    }, n2.prototype.getOrCreateAppearanceCharacteristics = function() {
      var t3 = this.MK();
      if (t3) return Vh.fromDict(t3);
      var e2 = Vh.fromDict(this.dict.context.obj({}));
      return this.dict.set(Co.of("MK"), e2.dict), e2;
    }, n2.prototype.getBorderStyle = function() {
      var t3 = this.BS();
      if (t3) return Mh.fromDict(t3);
    }, n2.prototype.getOrCreateBorderStyle = function() {
      var t3 = this.BS();
      if (t3) return Mh.fromDict(t3);
      var e2 = Mh.fromDict(this.dict.context.obj({}));
      return this.dict.set(Co.of("BS"), e2.dict), e2;
    }, n2.prototype.getOnValue = function() {
      var t3, e2 = null === (t3 = this.getAppearances()) || void 0 === t3 ? void 0 : t3.normal;
      if (e2 instanceof zo) for (var n3 = e2.keys(), r2 = 0, i2 = n3.length; r2 < i2; r2++) {
        var o2 = n3[r2];
        if (o2 !== Co.of("Off")) return o2;
      }
    }, n2.fromDict = function(t3) {
      return new n2(t3);
    }, n2.create = function(t3, e2) {
      return new n2(t3.obj({ Type: "Annot", Subtype: "Widget", Rect: [0, 0, 0, 0], Parent: e2 }));
    }, n2;
  })(Uh);
  var qh = (function(t2) {
    function n2() {
      return null !== t2 && t2.apply(this, arguments) || this;
    }
    return e(n2, t2), n2.prototype.FT = function() {
      var t3 = this.getInheritableAttribute(Co.of("FT"));
      return this.dict.context.lookup(t3, Co);
    }, n2.prototype.getWidgets = function() {
      var t3 = this.Kids();
      if (!t3) return [Wh.fromDict(this.dict)];
      for (var e2 = new Array(t3.size()), n3 = 0, r2 = t3.size(); n3 < r2; n3++) {
        var i2 = t3.lookup(n3, zo);
        e2[n3] = Wh.fromDict(i2);
      }
      return e2;
    }, n2.prototype.addWidget = function(t3) {
      this.normalizedEntries().Kids.push(t3);
    }, n2.prototype.removeWidget = function(t3) {
      var e2 = this.Kids();
      if (e2) {
        if (t3 < 0 || t3 > e2.size()) throw new or(t3, 0, e2.size());
        e2.remove(t3);
      } else {
        if (0 !== t3) throw new or(t3, 0, 0);
        this.setKids([]);
      }
    }, n2.prototype.normalizedEntries = function() {
      var t3 = this.Kids();
      return t3 || (t3 = this.dict.context.obj([this.ref]), this.dict.set(Co.of("Kids"), t3)), { Kids: t3 };
    }, n2.fromDict = function(t3, e2) {
      return new n2(t3, e2);
    }, n2;
  })(Ih);
  var Kh = (function(t2) {
    function n2() {
      return null !== t2 && t2.apply(this, arguments) || this;
    }
    return e(n2, t2), n2.prototype.Opt = function() {
      return this.dict.lookupMaybe(Co.of("Opt"), ia, Qo, go);
    }, n2.prototype.setOpt = function(t3) {
      this.dict.set(Co.of("Opt"), this.dict.context.obj(t3));
    }, n2.prototype.getExportValues = function() {
      var t3 = this.Opt();
      if (t3) {
        if (t3 instanceof ia || t3 instanceof Qo) return [t3];
        for (var e2 = [], n3 = 0, r2 = t3.size(); n3 < r2; n3++) {
          var i2 = t3.lookup(n3);
          (i2 instanceof ia || i2 instanceof Qo) && e2.push(i2);
        }
        return e2;
      }
    }, n2.prototype.removeExportValue = function(t3) {
      var e2 = this.Opt();
      if (e2) if (e2 instanceof ia || e2 instanceof Qo) {
        if (0 !== t3) throw new or(t3, 0, 0);
        this.setOpt([]);
      } else {
        if (t3 < 0 || t3 > e2.size()) throw new or(t3, 0, e2.size());
        e2.remove(t3);
      }
    }, n2.prototype.normalizeExportValues = function() {
      for (var t3, e2, n3, r2, i2 = null !== (t3 = this.getExportValues()) && void 0 !== t3 ? t3 : [], o2 = [], a2 = this.getWidgets(), s2 = 0, h2 = a2.length; s2 < h2; s2++) {
        var l2 = a2[s2], u2 = null !== (e2 = i2[s2]) && void 0 !== e2 ? e2 : Qo.fromText(null !== (r2 = null === (n3 = l2.getOnValue()) || void 0 === n3 ? void 0 : n3.decodeText()) && void 0 !== r2 ? r2 : "");
        o2.push(u2);
      }
      this.setOpt(o2);
    }, n2.prototype.addOpt = function(t3, e2) {
      var n3;
      this.normalizeExportValues();
      var r2, i2 = t3.decodeText();
      if (e2) for (var o2 = null !== (n3 = this.getExportValues()) && void 0 !== n3 ? n3 : [], a2 = 0, s2 = o2.length; a2 < s2; a2++) {
        o2[a2].decodeText() === i2 && (r2 = a2);
      }
      var h2 = this.Opt();
      return h2.push(t3), null != r2 ? r2 : h2.size() - 1;
    }, n2.prototype.addWidgetWithOpt = function(t3, e2, n3) {
      var r2 = this.addOpt(e2, n3), i2 = Co.of(String(r2));
      return this.addWidget(t3), i2;
    }, n2;
  })(qh);
  var Lh = (function(t2) {
    function n2() {
      return null !== t2 && t2.apply(this, arguments) || this;
    }
    return e(n2, t2), n2.prototype.setValue = function(t3) {
      var e2;
      if (t3 !== (null !== (e2 = this.getOnValue()) && void 0 !== e2 ? e2 : Co.of("Yes")) && t3 !== Co.of("Off")) throw new ar();
      this.dict.set(Co.of("V"), t3);
      for (var n3 = this.getWidgets(), r2 = 0, i2 = n3.length; r2 < i2; r2++) {
        var o2 = n3[r2], a2 = o2.getOnValue() === t3 ? t3 : Co.of("Off");
        o2.setAppearanceState(a2);
      }
    }, n2.prototype.getValue = function() {
      var t3 = this.V();
      return t3 instanceof Co ? t3 : Co.of("Off");
    }, n2.prototype.getOnValue = function() {
      var t3 = this.getWidgets()[0];
      return null == t3 ? void 0 : t3.getOnValue();
    }, n2.fromDict = function(t3, e2) {
      return new n2(t3, e2);
    }, n2.create = function(t3) {
      var e2 = t3.obj({ FT: "Btn", Kids: [] });
      return new n2(e2, t3.register(e2));
    }, n2;
  })(Kh);
  var Gh = function(t2) {
    return 1 << t2;
  };
  !(function(t2) {
    t2[t2.ReadOnly = Gh(0)] = "ReadOnly", t2[t2.Required = Gh(1)] = "Required", t2[t2.NoExport = Gh(2)] = "NoExport";
  })(Bh || (Bh = {})), (function(t2) {
    t2[t2.NoToggleToOff = Gh(14)] = "NoToggleToOff", t2[t2.Radio = Gh(15)] = "Radio", t2[t2.PushButton = Gh(16)] = "PushButton", t2[t2.RadiosInUnison = Gh(25)] = "RadiosInUnison";
  })(Nh || (Nh = {})), (function(t2) {
    t2[t2.Multiline = Gh(12)] = "Multiline", t2[t2.Password = Gh(13)] = "Password", t2[t2.FileSelect = Gh(20)] = "FileSelect", t2[t2.DoNotSpellCheck = Gh(22)] = "DoNotSpellCheck", t2[t2.DoNotScroll = Gh(23)] = "DoNotScroll", t2[t2.Comb = Gh(24)] = "Comb", t2[t2.RichText = Gh(25)] = "RichText";
  })(Ph || (Ph = {})), (function(t2) {
    t2[t2.Combo = Gh(17)] = "Combo", t2[t2.Edit = Gh(18)] = "Edit", t2[t2.Sort = Gh(19)] = "Sort", t2[t2.MultiSelect = Gh(21)] = "MultiSelect", t2[t2.DoNotSpellCheck = Gh(22)] = "DoNotSpellCheck", t2[t2.CommitOnSelChange = Gh(26)] = "CommitOnSelChange";
  })(Dh || (Dh = {}));
  var Hh = (function(t2) {
    function n2() {
      return null !== t2 && t2.apply(this, arguments) || this;
    }
    return e(n2, t2), n2.prototype.setValues = function(t3) {
      if (this.hasFlag(Dh.Combo) && !this.hasFlag(Dh.Edit) && !this.valuesAreValid(t3)) throw new ar();
      if (0 === t3.length && this.dict.delete(Co.of("V")), 1 === t3.length && this.dict.set(Co.of("V"), t3[0]), t3.length > 1) {
        if (!this.hasFlag(Dh.MultiSelect)) throw new sr();
        this.dict.set(Co.of("V"), this.dict.context.obj(t3));
      }
      this.updateSelectedIndices(t3);
    }, n2.prototype.valuesAreValid = function(t3) {
      for (var e2 = this.getOptions(), n3 = function(n4, r3) {
        var i3 = t3[n4].decodeText();
        if (!e2.find((function(t4) {
          return i3 === (t4.display || t4.value).decodeText();
        }))) return { value: false };
      }, r2 = 0, i2 = t3.length; r2 < i2; r2++) {
        var o2 = n3(r2);
        if ("object" == typeof o2) return o2.value;
      }
      return true;
    }, n2.prototype.updateSelectedIndices = function(t3) {
      if (t3.length > 1) {
        for (var e2 = new Array(t3.length), n3 = this.getOptions(), r2 = function(r3, i3) {
          var o3 = t3[r3].decodeText();
          e2[r3] = n3.findIndex((function(t4) {
            return o3 === (t4.display || t4.value).decodeText();
          }));
        }, i2 = 0, o2 = t3.length; i2 < o2; i2++) r2(i2);
        this.dict.set(Co.of("I"), this.dict.context.obj(e2.sort()));
      } else this.dict.delete(Co.of("I"));
    }, n2.prototype.getValues = function() {
      var t3 = this.V();
      if (t3 instanceof ia || t3 instanceof Qo) return [t3];
      if (t3 instanceof go) {
        for (var e2 = [], n3 = 0, r2 = t3.size(); n3 < r2; n3++) {
          var i2 = t3.lookup(n3);
          (i2 instanceof ia || i2 instanceof Qo) && e2.push(i2);
        }
        return e2;
      }
      return [];
    }, n2.prototype.Opt = function() {
      return this.dict.lookupMaybe(Co.of("Opt"), ia, Qo, go);
    }, n2.prototype.setOptions = function(t3) {
      for (var e2 = new Array(t3.length), n3 = 0, r2 = t3.length; n3 < r2; n3++) {
        var i2 = t3[n3], o2 = i2.value, a2 = i2.display;
        e2[n3] = this.dict.context.obj([o2, a2 || o2]);
      }
      this.dict.set(Co.of("Opt"), this.dict.context.obj(e2));
    }, n2.prototype.getOptions = function() {
      var t3 = this.Opt();
      if (t3 instanceof ia || t3 instanceof Qo) return [{ value: t3, display: t3 }];
      if (t3 instanceof go) {
        for (var e2 = [], n3 = 0, r2 = t3.size(); n3 < r2; n3++) {
          var i2 = t3.lookup(n3);
          if ((i2 instanceof ia || i2 instanceof Qo) && e2.push({ value: i2, display: i2 }), i2 instanceof go && i2.size() > 0) {
            var o2 = i2.lookup(0, ia, Qo), a2 = i2.lookupMaybe(1, ia, Qo);
            e2.push({ value: o2, display: a2 || o2 });
          }
        }
        return e2;
      }
      return [];
    }, n2;
  })(qh);
  var _h = (function(t2) {
    function n2() {
      return null !== t2 && t2.apply(this, arguments) || this;
    }
    return e(n2, t2), n2.fromDict = function(t3, e2) {
      return new n2(t3, e2);
    }, n2.create = function(t3) {
      var e2 = t3.obj({ FT: "Ch", Ff: Dh.Combo, Kids: [] });
      return new n2(e2, t3.register(e2));
    }, n2;
  })(Hh);
  var Xh = (function(t2) {
    function n2() {
      return null !== t2 && t2.apply(this, arguments) || this;
    }
    return e(n2, t2), n2.prototype.addField = function(t3) {
      var e2 = this.normalizedEntries().Kids;
      null == e2 || e2.push(t3);
    }, n2.prototype.normalizedEntries = function() {
      var t3 = this.Kids();
      return t3 || (t3 = this.dict.context.obj([]), this.dict.set(Co.of("Kids"), t3)), { Kids: t3 };
    }, n2.fromDict = function(t3, e2) {
      return new n2(t3, e2);
    }, n2.create = function(t3) {
      var e2 = t3.obj({});
      return new n2(e2, t3.register(e2));
    }, n2;
  })(Ih);
  var Zh = (function(t2) {
    function n2() {
      return null !== t2 && t2.apply(this, arguments) || this;
    }
    return e(n2, t2), n2.fromDict = function(t3, e2) {
      return new n2(t3, e2);
    }, n2;
  })(qh);
  var Yh = (function(t2) {
    function n2() {
      return null !== t2 && t2.apply(this, arguments) || this;
    }
    return e(n2, t2), n2.prototype.MaxLen = function() {
      var t3 = this.dict.lookup(Co.of("MaxLen"));
      if (t3 instanceof po) return t3;
    }, n2.prototype.Q = function() {
      var t3 = this.dict.lookup(Co.of("Q"));
      if (t3 instanceof po) return t3;
    }, n2.prototype.setMaxLength = function(t3) {
      this.dict.set(Co.of("MaxLen"), po.of(t3));
    }, n2.prototype.removeMaxLength = function() {
      this.dict.delete(Co.of("MaxLen"));
    }, n2.prototype.getMaxLength = function() {
      var t3;
      return null === (t3 = this.MaxLen()) || void 0 === t3 ? void 0 : t3.asNumber();
    }, n2.prototype.setQuadding = function(t3) {
      this.dict.set(Co.of("Q"), po.of(t3));
    }, n2.prototype.getQuadding = function() {
      var t3;
      return null === (t3 = this.Q()) || void 0 === t3 ? void 0 : t3.asNumber();
    }, n2.prototype.setValue = function(t3) {
      this.dict.set(Co.of("V"), t3);
    }, n2.prototype.removeValue = function() {
      this.dict.delete(Co.of("V"));
    }, n2.prototype.getValue = function() {
      var t3 = this.V();
      if (t3 instanceof ia || t3 instanceof Qo) return t3;
    }, n2.fromDict = function(t3, e2) {
      return new n2(t3, e2);
    }, n2.create = function(t3) {
      var e2 = t3.obj({ FT: "Tx", Kids: [] });
      return new n2(e2, t3.register(e2));
    }, n2;
  })(qh);
  var Jh = (function(t2) {
    function n2() {
      return null !== t2 && t2.apply(this, arguments) || this;
    }
    return e(n2, t2), n2.fromDict = function(t3, e2) {
      return new n2(t3, e2);
    }, n2.create = function(t3) {
      var e2 = t3.obj({ FT: "Btn", Ff: Nh.PushButton, Kids: [] });
      return new n2(e2, t3.register(e2));
    }, n2;
  })(Kh);
  var Qh = (function(t2) {
    function n2() {
      return null !== t2 && t2.apply(this, arguments) || this;
    }
    return e(n2, t2), n2.prototype.setValue = function(t3) {
      if (!this.getOnValues().includes(t3) && t3 !== Co.of("Off")) throw new ar();
      this.dict.set(Co.of("V"), t3);
      for (var e2 = this.getWidgets(), n3 = 0, r2 = e2.length; n3 < r2; n3++) {
        var i2 = e2[n3], o2 = i2.getOnValue() === t3 ? t3 : Co.of("Off");
        i2.setAppearanceState(o2);
      }
    }, n2.prototype.getValue = function() {
      var t3 = this.V();
      return t3 instanceof Co ? t3 : Co.of("Off");
    }, n2.prototype.getOnValues = function() {
      for (var t3 = this.getWidgets(), e2 = [], n3 = 0, r2 = t3.length; n3 < r2; n3++) {
        var i2 = t3[n3].getOnValue();
        i2 && e2.push(i2);
      }
      return e2;
    }, n2.fromDict = function(t3, e2) {
      return new n2(t3, e2);
    }, n2.create = function(t3) {
      var e2 = t3.obj({ FT: "Btn", Ff: Nh.Radio, Kids: [] });
      return new n2(e2, t3.register(e2));
    }, n2;
  })(Kh);
  var $h = (function(t2) {
    function n2() {
      return null !== t2 && t2.apply(this, arguments) || this;
    }
    return e(n2, t2), n2.fromDict = function(t3, e2) {
      return new n2(t3, e2);
    }, n2.create = function(t3) {
      var e2 = t3.obj({ FT: "Ch", Kids: [] });
      return new n2(e2, t3.register(e2));
    }, n2;
  })(Hh);
  var tl = function(t2) {
    if (!t2) return [];
    for (var e2 = [], n2 = 0, r2 = t2.size(); n2 < r2; n2++) {
      var i2 = t2.get(n2), o2 = t2.lookup(n2);
      i2 instanceof No && o2 instanceof zo && e2.push([el(o2, i2), i2]);
    }
    return e2;
  };
  var el = function(t2, e2) {
    return nl(t2) ? Xh.fromDict(t2, e2) : rl(t2, e2);
  };
  var nl = function(t2) {
    var e2 = t2.lookup(Co.of("Kids"));
    if (e2 instanceof go) for (var n2 = 0, r2 = e2.size(); n2 < r2; n2++) {
      var i2 = e2.lookup(n2);
      if (i2 instanceof zo && i2.has(Co.of("T"))) return true;
    }
    return false;
  };
  var rl = function(t2, e2) {
    var n2 = sl(t2, Co.of("FT")), r2 = t2.context.lookup(n2, Co);
    return r2 === Co.of("Btn") ? il(t2, e2) : r2 === Co.of("Ch") ? ol(t2, e2) : r2 === Co.of("Tx") ? Yh.fromDict(t2, e2) : r2 === Co.of("Sig") ? Zh.fromDict(t2, e2) : qh.fromDict(t2, e2);
  };
  var il = function(t2, e2) {
    var n2, r2 = sl(t2, Co.of("Ff")), i2 = t2.context.lookupMaybe(r2, po), o2 = null !== (n2 = null == i2 ? void 0 : i2.asNumber()) && void 0 !== n2 ? n2 : 0;
    return al(o2, Nh.PushButton) ? Jh.fromDict(t2, e2) : al(o2, Nh.Radio) ? Qh.fromDict(t2, e2) : Lh.fromDict(t2, e2);
  };
  var ol = function(t2, e2) {
    var n2, r2 = sl(t2, Co.of("Ff")), i2 = t2.context.lookupMaybe(r2, po), o2 = null !== (n2 = null == i2 ? void 0 : i2.asNumber()) && void 0 !== n2 ? n2 : 0;
    return al(o2, Dh.Combo) ? _h.fromDict(t2, e2) : $h.fromDict(t2, e2);
  };
  var al = function(t2, e2) {
    return 0 != (t2 & e2);
  };
  var sl = function(t2, e2) {
    var n2;
    return hl(t2, (function(t3) {
      n2 || (n2 = t3.get(e2));
    })), n2;
  };
  var hl = function(t2, e2) {
    e2(t2);
    var n2 = t2.lookupMaybe(Co.of("Parent"), zo);
    n2 && hl(n2, e2);
  };
  var ll = (function() {
    function t2(t3) {
      this.dict = t3;
    }
    return t2.prototype.Fields = function() {
      var t3 = this.dict.lookup(Co.of("Fields"));
      if (t3 instanceof go) return t3;
    }, t2.prototype.getFields = function() {
      for (var t3 = this.normalizedEntries().Fields, e2 = new Array(t3.size()), n2 = 0, r2 = t3.size(); n2 < r2; n2++) {
        var i2 = t3.get(n2), o2 = t3.lookup(n2, zo);
        e2[n2] = [el(o2, i2), i2];
      }
      return e2;
    }, t2.prototype.getAllFields = function() {
      var t3 = [], e2 = function(n2) {
        if (n2) for (var r2 = 0, i2 = n2.length; r2 < i2; r2++) {
          var o2 = n2[r2];
          t3.push(o2);
          var a2 = o2[0];
          a2 instanceof Xh && e2(tl(a2.Kids()));
        }
      };
      return e2(this.getFields()), t3;
    }, t2.prototype.addField = function(t3) {
      var e2 = this.normalizedEntries().Fields;
      null == e2 || e2.push(t3);
    }, t2.prototype.removeField = function(t3) {
      var e2 = t3.getParent(), n2 = void 0 === e2 ? this.normalizedEntries().Fields : e2.Kids(), r2 = null == n2 ? void 0 : n2.indexOf(t3.ref);
      if (void 0 === n2 || void 0 === r2) throw new Error("Tried to remove inexistent field " + t3.getFullyQualifiedName());
      n2.remove(r2), void 0 !== e2 && 0 === n2.size() && this.removeField(e2);
    }, t2.prototype.normalizedEntries = function() {
      var t3 = this.Fields();
      return t3 || (t3 = this.dict.context.obj([]), this.dict.set(Co.of("Fields"), t3)), { Fields: t3 };
    }, t2.fromDict = function(e2) {
      return new t2(e2);
    }, t2.create = function(e2) {
      return new t2(e2.obj({ Fields: [] }));
    }, t2;
  })();
  var ul = (function(t2) {
    function n2() {
      return null !== t2 && t2.apply(this, arguments) || this;
    }
    return e(n2, t2), n2.prototype.Pages = function() {
      return this.lookup(Co.of("Pages"), zo);
    }, n2.prototype.AcroForm = function() {
      return this.lookupMaybe(Co.of("AcroForm"), zo);
    }, n2.prototype.getAcroForm = function() {
      var t3 = this.AcroForm();
      if (t3) return ll.fromDict(t3);
    }, n2.prototype.getOrCreateAcroForm = function() {
      var t3 = this.getAcroForm();
      if (!t3) {
        t3 = ll.create(this.context);
        var e2 = this.context.register(t3.dict);
        this.set(Co.of("AcroForm"), e2);
      }
      return t3;
    }, n2.prototype.ViewerPreferences = function() {
      return this.lookupMaybe(Co.of("ViewerPreferences"), zo);
    }, n2.prototype.getViewerPreferences = function() {
      var t3 = this.ViewerPreferences();
      if (t3) return jh.fromDict(t3);
    }, n2.prototype.getOrCreateViewerPreferences = function() {
      var t3 = this.getViewerPreferences();
      if (!t3) {
        t3 = jh.create(this.context);
        var e2 = this.context.register(t3.dict);
        this.set(Co.of("ViewerPreferences"), e2);
      }
      return t3;
    }, n2.prototype.insertLeafNode = function(t3, e2) {
      var n3 = this.get(Co.of("Pages"));
      return this.Pages().insertLeafNode(t3, e2) || n3;
    }, n2.prototype.removeLeafNode = function(t3) {
      this.Pages().removeLeafNode(t3);
    }, n2.withContextAndPages = function(t3, e2) {
      var r2 = /* @__PURE__ */ new Map();
      return r2.set(Co.of("Type"), Co.of("Catalog")), r2.set(Co.of("Pages"), e2), new n2(r2, t3);
    }, n2.fromMapWithContext = function(t3, e2) {
      return new n2(t3, e2);
    }, n2;
  })(zo);
  var cl = (function(t2) {
    function n2() {
      return null !== t2 && t2.apply(this, arguments) || this;
    }
    return e(n2, t2), n2.prototype.Parent = function() {
      return this.lookup(Co.of("Parent"));
    }, n2.prototype.Kids = function() {
      return this.lookup(Co.of("Kids"), go);
    }, n2.prototype.Count = function() {
      return this.lookup(Co.of("Count"), po);
    }, n2.prototype.pushTreeNode = function(t3) {
      this.Kids().push(t3);
    }, n2.prototype.pushLeafNode = function(t3) {
      var e2 = this.Kids();
      this.insertLeafKid(e2.size(), t3);
    }, n2.prototype.insertLeafNode = function(t3, e2) {
      var r2 = this.Kids(), i2 = this.Count().asNumber();
      if (e2 > i2) throw new rr(e2, i2);
      for (var o2 = e2, a2 = 0, s2 = r2.size(); a2 < s2; a2++) {
        if (0 === o2) return void this.insertLeafKid(a2, t3);
        var h2 = r2.get(a2), l2 = this.context.lookup(h2);
        if (l2 instanceof n2) {
          if (l2.Count().asNumber() > o2) return l2.insertLeafNode(t3, o2) || h2;
          o2 -= l2.Count().asNumber();
        }
        l2 instanceof Wo && (o2 -= 1);
      }
      if (0 !== o2) throw new ir(e2, "insertLeafNode");
      this.insertLeafKid(r2.size(), t3);
    }, n2.prototype.removeLeafNode = function(t3, e2) {
      void 0 === e2 && (e2 = true);
      var r2 = this.Kids(), i2 = this.Count().asNumber();
      if (t3 >= i2) throw new rr(t3, i2);
      for (var o2 = t3, a2 = 0, s2 = r2.size(); a2 < s2; a2++) {
        var h2 = r2.get(a2), l2 = this.context.lookup(h2);
        if (l2 instanceof n2) {
          if (l2.Count().asNumber() > o2) return l2.removeLeafNode(o2, e2), void (e2 && 0 === l2.Kids().size() && r2.remove(a2));
          o2 -= l2.Count().asNumber();
        }
        if (l2 instanceof Wo) {
          if (0 === o2) return void this.removeKid(a2);
          o2 -= 1;
        }
      }
      throw new ir(t3, "removeLeafNode");
    }, n2.prototype.ascend = function(t3) {
      t3(this);
      var e2 = this.Parent();
      e2 && e2.ascend(t3);
    }, n2.prototype.traverse = function(t3) {
      for (var e2 = this.Kids(), r2 = 0, i2 = e2.size(); r2 < i2; r2++) {
        var o2 = e2.get(r2), a2 = this.context.lookup(o2);
        a2 instanceof n2 && a2.traverse(t3), t3(a2, o2);
      }
    }, n2.prototype.insertLeafKid = function(t3, e2) {
      var n3 = this.Kids();
      this.ascend((function(t4) {
        var e3 = t4.Count().asNumber() + 1;
        t4.set(Co.of("Count"), po.of(e3));
      })), n3.insert(t3, e2);
    }, n2.prototype.removeKid = function(t3) {
      var e2 = this.Kids();
      e2.lookup(t3) instanceof Wo && this.ascend((function(t4) {
        var e3 = t4.Count().asNumber() - 1;
        t4.set(Co.of("Count"), po.of(e3));
      })), e2.remove(t3);
    }, n2.withContext = function(t3, e2) {
      var r2 = /* @__PURE__ */ new Map();
      return r2.set(Co.of("Type"), Co.of("Pages")), r2.set(Co.of("Kids"), t3.obj([])), r2.set(Co.of("Count"), t3.obj(0)), e2 && r2.set(Co.of("Parent"), e2), new n2(r2, t3);
    }, n2.fromMapWithContext = function(t3, e2) {
      return new n2(t3, e2);
    }, n2;
  })(zo);
  var dl = new Uint8Array(256);
  dl[wr.Zero] = 1, dl[wr.One] = 1, dl[wr.Two] = 1, dl[wr.Three] = 1, dl[wr.Four] = 1, dl[wr.Five] = 1, dl[wr.Six] = 1, dl[wr.Seven] = 1, dl[wr.Eight] = 1, dl[wr.Nine] = 1;
  var fl = new Uint8Array(256);
  fl[wr.Period] = 1, fl[wr.Plus] = 1, fl[wr.Minus] = 1;
  for (pl = new Uint8Array(256), gl = 0; gl < 256; gl++) pl[gl] = dl[gl] || fl[gl] ? 1 : 0;
  var pl;
  var gl;
  var vl;
  var yl = wr.Newline;
  var ml = wr.CarriageReturn;
  var bl = (function() {
    function t2(t3, e2) {
      void 0 === e2 && (e2 = false), this.bytes = t3, this.capNumbers = e2;
    }
    return t2.prototype.parseRawInt = function() {
      for (var t3 = ""; !this.bytes.done(); ) {
        var e2 = this.bytes.peek();
        if (!dl[e2]) break;
        t3 += m(this.bytes.next());
      }
      var n2 = Number(t3);
      if (!t3 || !isFinite(n2)) throw new ur(this.bytes.position(), t3);
      return n2;
    }, t2.prototype.parseRawNumber = function() {
      for (var t3 = ""; !this.bytes.done(); ) {
        var e2 = this.bytes.peek();
        if (!pl[e2]) break;
        if (t3 += m(this.bytes.next()), e2 === wr.Period) break;
      }
      for (; !this.bytes.done(); ) {
        e2 = this.bytes.peek();
        if (!dl[e2]) break;
        t3 += m(this.bytes.next());
      }
      var n2 = Number(t3);
      if (!t3 || !isFinite(n2)) throw new ur(this.bytes.position(), t3);
      if (n2 > Number.MAX_SAFE_INTEGER) {
        if (this.capNumbers) {
          var r2 = "Parsed number that is too large for some PDF readers: " + t3 + ", using Number.MAX_SAFE_INTEGER instead.";
          return console.warn(r2), Number.MAX_SAFE_INTEGER;
        }
        r2 = "Parsed number that is too large for some PDF readers: " + t3 + ", not capping.";
        console.warn(r2);
      }
      return n2;
    }, t2.prototype.skipWhitespace = function() {
      for (; !this.bytes.done() && bo[this.bytes.peek()]; ) this.bytes.next();
    }, t2.prototype.skipLine = function() {
      for (; !this.bytes.done(); ) {
        var t3 = this.bytes.peek();
        if (t3 === yl || t3 === ml) return;
        this.bytes.next();
      }
    }, t2.prototype.skipComment = function() {
      if (this.bytes.peek() !== wr.Percent) return false;
      for (; !this.bytes.done(); ) {
        var t3 = this.bytes.peek();
        if (t3 === yl || t3 === ml) return true;
        this.bytes.next();
      }
      return true;
    }, t2.prototype.skipWhitespaceAndComments = function() {
      for (this.skipWhitespace(); this.skipComment(); ) this.skipWhitespace();
    }, t2.prototype.matchKeyword = function(t3) {
      for (var e2 = this.bytes.offset(), n2 = 0, r2 = t3.length; n2 < r2; n2++) if (this.bytes.done() || this.bytes.next() !== t3[n2]) return this.bytes.moveTo(e2), false;
      return true;
    }, t2;
  })();
  var wl = (function() {
    function t2(t3) {
      this.idx = 0, this.line = 0, this.column = 0, this.bytes = t3, this.length = this.bytes.length;
    }
    return t2.prototype.moveTo = function(t3) {
      this.idx = t3;
    }, t2.prototype.next = function() {
      var t3 = this.bytes[this.idx++];
      return t3 === wr.Newline ? (this.line += 1, this.column = 0) : this.column += 1, t3;
    }, t2.prototype.assertNext = function(t3) {
      if (this.peek() !== t3) throw new dr(this.position(), t3, this.peek());
      return this.next();
    }, t2.prototype.peek = function() {
      return this.bytes[this.idx];
    }, t2.prototype.peekAhead = function(t3) {
      return this.bytes[this.idx + t3];
    }, t2.prototype.peekAt = function(t3) {
      return this.bytes[t3];
    }, t2.prototype.done = function() {
      return this.idx >= this.length;
    }, t2.prototype.offset = function() {
      return this.idx;
    }, t2.prototype.slice = function(t3, e2) {
      return this.bytes.slice(t3, e2);
    }, t2.prototype.position = function() {
      return { line: this.line, column: this.column, offset: this.idx };
    }, t2.of = function(e2) {
      return new t2(e2);
    }, t2.fromPDFRawStream = function(e2) {
      return t2.of(Th(e2).decode());
    }, t2;
  })();
  var xl = wr.Space;
  var kl = wr.CarriageReturn;
  var Sl = wr.Newline;
  var Fl = [wr.s, wr.t, wr.r, wr.e, wr.a, wr.m];
  var Cl = [wr.e, wr.n, wr.d, wr.s, wr.t, wr.r, wr.e, wr.a, wr.m];
  var Al = { header: [wr.Percent, wr.P, wr.D, wr.F, wr.Dash], eof: [wr.Percent, wr.Percent, wr.E, wr.O, wr.F], obj: [wr.o, wr.b, wr.j], endobj: [wr.e, wr.n, wr.d, wr.o, wr.b, wr.j], xref: [wr.x, wr.r, wr.e, wr.f], trailer: [wr.t, wr.r, wr.a, wr.i, wr.l, wr.e, wr.r], startxref: [wr.s, wr.t, wr.a, wr.r, wr.t, wr.x, wr.r, wr.e, wr.f], true: [wr.t, wr.r, wr.u, wr.e], false: [wr.f, wr.a, wr.l, wr.s, wr.e], null: [wr.n, wr.u, wr.l, wr.l], stream: Fl, streamEOF1: o(Fl, [xl, kl, Sl]), streamEOF2: o(Fl, [kl, Sl]), streamEOF3: o(Fl, [kl]), streamEOF4: o(Fl, [Sl]), endstream: Cl, EOF1endstream: o([kl, Sl], Cl), EOF2endstream: o([kl], Cl), EOF3endstream: o([Sl], Cl) };
  var zl = (function(t2) {
    function n2(e2, n3, r2) {
      void 0 === r2 && (r2 = false);
      var i2 = t2.call(this, e2, r2) || this;
      return i2.context = n3, i2;
    }
    return e(n2, t2), n2.prototype.parseObject = function() {
      if (this.skipWhitespaceAndComments(), this.matchKeyword(Al.true)) return yo.True;
      if (this.matchKeyword(Al.false)) return yo.False;
      if (this.matchKeyword(Al.null)) return Ao;
      var t3 = this.bytes.peek();
      if (t3 === wr.LessThan && this.bytes.peekAhead(1) === wr.LessThan) return this.parseDictOrStream();
      if (t3 === wr.LessThan) return this.parseHexString();
      if (t3 === wr.LeftParen) return this.parseString();
      if (t3 === wr.ForwardSlash) return this.parseName();
      if (t3 === wr.LeftSquareBracket) return this.parseArray();
      if (pl[t3]) return this.parseNumberOrRef();
      throw new fr(this.bytes.position(), t3);
    }, n2.prototype.parseNumberOrRef = function() {
      var t3 = this.parseRawNumber();
      this.skipWhitespaceAndComments();
      var e2 = this.bytes.offset();
      if (dl[this.bytes.peek()]) {
        var n3 = this.parseRawNumber();
        if (this.skipWhitespaceAndComments(), this.bytes.peek() === wr.R) return this.bytes.assertNext(wr.R), No.of(t3, n3);
      }
      return this.bytes.moveTo(e2), po.of(t3);
    }, n2.prototype.parseHexString = function() {
      var t3 = "";
      for (this.bytes.assertNext(wr.LessThan); !this.bytes.done() && this.bytes.peek() !== wr.GreaterThan; ) t3 += m(this.bytes.next());
      return this.bytes.assertNext(wr.GreaterThan), Qo.of(t3);
    }, n2.prototype.parseString = function() {
      for (var t3 = 0, e2 = false, n3 = ""; !this.bytes.done(); ) {
        var r2 = this.bytes.next();
        if (n3 += m(r2), e2 || (r2 === wr.LeftParen && (t3 += 1), r2 === wr.RightParen && (t3 -= 1)), r2 === wr.BackSlash ? e2 = !e2 : e2 && (e2 = false), 0 === t3) return ia.of(n3.substring(1, n3.length - 1));
      }
      throw new vr(this.bytes.position());
    }, n2.prototype.parseName = function() {
      this.bytes.assertNext(wr.ForwardSlash);
      for (var t3 = ""; !this.bytes.done(); ) {
        var e2 = this.bytes.peek();
        if (bo[e2] || mo[e2]) break;
        t3 += m(e2), this.bytes.next();
      }
      return Co.of(t3);
    }, n2.prototype.parseArray = function() {
      this.bytes.assertNext(wr.LeftSquareBracket), this.skipWhitespaceAndComments();
      for (var t3 = go.withContext(this.context); this.bytes.peek() !== wr.RightSquareBracket; ) {
        var e2 = this.parseObject();
        t3.push(e2), this.skipWhitespaceAndComments();
      }
      return this.bytes.assertNext(wr.RightSquareBracket), t3;
    }, n2.prototype.parseDict = function() {
      this.bytes.assertNext(wr.LessThan), this.bytes.assertNext(wr.LessThan), this.skipWhitespaceAndComments();
      for (var t3 = /* @__PURE__ */ new Map(); !this.bytes.done() && this.bytes.peek() !== wr.GreaterThan && this.bytes.peekAhead(1) !== wr.GreaterThan; ) {
        var e2 = this.parseName(), n3 = this.parseObject();
        t3.set(e2, n3), this.skipWhitespaceAndComments();
      }
      this.skipWhitespaceAndComments(), this.bytes.assertNext(wr.GreaterThan), this.bytes.assertNext(wr.GreaterThan);
      var r2 = t3.get(Co.of("Type"));
      return r2 === Co.of("Catalog") ? ul.fromMapWithContext(t3, this.context) : r2 === Co.of("Pages") ? cl.fromMapWithContext(t3, this.context) : r2 === Co.of("Page") ? Wo.fromMapWithContext(t3, this.context) : zo.fromMapWithContext(t3, this.context);
    }, n2.prototype.parseDictOrStream = function() {
      var t3 = this.bytes.position(), e2 = this.parseDict();
      if (this.skipWhitespaceAndComments(), !(this.matchKeyword(Al.streamEOF1) || this.matchKeyword(Al.streamEOF2) || this.matchKeyword(Al.streamEOF3) || this.matchKeyword(Al.streamEOF4) || this.matchKeyword(Al.stream))) return e2;
      var n3, r2 = this.bytes.offset(), i2 = e2.get(Co.of("Length"));
      i2 instanceof po ? (n3 = r2 + i2.asNumber(), this.bytes.moveTo(n3), this.skipWhitespaceAndComments(), this.matchKeyword(Al.endstream) || (this.bytes.moveTo(r2), n3 = this.findEndOfStreamFallback(t3))) : n3 = this.findEndOfStreamFallback(t3);
      var o2 = this.bytes.slice(r2, n3);
      return Oo.of(e2, o2);
    }, n2.prototype.findEndOfStreamFallback = function(t3) {
      for (var e2 = 1, n3 = this.bytes.offset(); !this.bytes.done() && (n3 = this.bytes.offset(), this.matchKeyword(Al.stream) ? e2 += 1 : this.matchKeyword(Al.EOF1endstream) || this.matchKeyword(Al.EOF2endstream) || this.matchKeyword(Al.EOF3endstream) || this.matchKeyword(Al.endstream) ? e2 -= 1 : this.bytes.next(), 0 !== e2); ) ;
      if (0 !== e2) throw new gr(t3);
      return n3;
    }, n2.forBytes = function(t3, e2, r2) {
      return new n2(wl.of(t3), e2, r2);
    }, n2.forByteStream = function(t3, e2, r2) {
      return void 0 === r2 && (r2 = false), new n2(t3, e2, r2);
    }, n2;
  })(bl);
  var Tl = (function(t2) {
    function n2(e2, n3) {
      var r2 = t2.call(this, wl.fromPDFRawStream(e2), e2.dict.context) || this, i2 = e2.dict;
      return r2.alreadyParsed = false, r2.shouldWaitForTick = n3 || function() {
        return false;
      }, r2.firstOffset = i2.lookup(Co.of("First"), po).asNumber(), r2.objectCount = i2.lookup(Co.of("N"), po).asNumber(), r2;
    }
    return e(n2, t2), n2.prototype.parseIntoContext = function() {
      return r(this, void 0, void 0, (function() {
        var t3, e2, n3, r2, o2, a2, s2, h2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              if (this.alreadyParsed) throw new Yn("PDFObjectStreamParser", "parseIntoContext");
              this.alreadyParsed = true, t3 = this.parseOffsetsAndObjectNumbers(), e2 = 0, n3 = t3.length, i2.label = 1;
            case 1:
              return e2 < n3 ? (r2 = t3[e2], o2 = r2.objectNumber, a2 = r2.offset, this.bytes.moveTo(this.firstOffset + a2), s2 = this.parseObject(), h2 = No.of(o2, 0), this.context.assign(h2, s2), this.shouldWaitForTick() ? [4, Z()] : [3, 3]) : [3, 4];
            case 2:
              i2.sent(), i2.label = 3;
            case 3:
              return e2++, [3, 1];
            case 4:
              return [2];
          }
        }));
      }));
    }, n2.prototype.parseOffsetsAndObjectNumbers = function() {
      for (var t3 = [], e2 = 0, n3 = this.objectCount; e2 < n3; e2++) {
        this.skipWhitespaceAndComments();
        var r2 = this.parseRawInt();
        this.skipWhitespaceAndComments();
        var i2 = this.parseRawInt();
        t3.push({ objectNumber: r2, offset: i2 });
      }
      return t3;
    }, n2.forStream = function(t3, e2) {
      return new n2(t3, e2);
    }, n2;
  })(zl);
  var Ol = (function() {
    function t2(t3) {
      this.alreadyParsed = false, this.dict = t3.dict, this.bytes = wl.fromPDFRawStream(t3), this.context = this.dict.context;
      var e2 = this.dict.lookup(Co.of("Size"), po), n2 = this.dict.lookup(Co.of("Index"));
      if (n2 instanceof go) {
        this.subsections = [];
        for (var r2 = 0, i2 = n2.size(); r2 < i2; r2 += 2) {
          var o2 = n2.lookup(r2 + 0, po).asNumber(), a2 = n2.lookup(r2 + 1, po).asNumber();
          this.subsections.push({ firstObjectNumber: o2, length: a2 });
        }
      } else this.subsections = [{ firstObjectNumber: 0, length: e2.asNumber() }];
      var s2 = this.dict.lookup(Co.of("W"), go);
      this.byteWidths = [-1, -1, -1];
      for (r2 = 0, i2 = s2.size(); r2 < i2; r2++) this.byteWidths[r2] = s2.lookup(r2, po).asNumber();
    }
    return t2.prototype.parseIntoContext = function() {
      if (this.alreadyParsed) throw new Yn("PDFXRefStreamParser", "parseIntoContext");
      return this.alreadyParsed = true, this.context.trailerInfo = { Root: this.dict.get(Co.of("Root")), Encrypt: this.dict.get(Co.of("Encrypt")), Info: this.dict.get(Co.of("Info")), ID: this.dict.get(Co.of("ID")) }, this.parseEntries();
    }, t2.prototype.parseEntries = function() {
      for (var t3 = [], e2 = this.byteWidths, n2 = e2[0], r2 = e2[1], i2 = e2[2], o2 = 0, a2 = this.subsections.length; o2 < a2; o2++) for (var s2 = this.subsections[o2], h2 = s2.firstObjectNumber, l2 = s2.length, u2 = 0; u2 < l2; u2++) {
        for (var c2 = 0, d2 = 0, f2 = n2; d2 < f2; d2++) c2 = c2 << 8 | this.bytes.next();
        var p2 = 0;
        for (d2 = 0, f2 = r2; d2 < f2; d2++) p2 = p2 << 8 | this.bytes.next();
        var g2 = 0;
        for (d2 = 0, f2 = i2; d2 < f2; d2++) g2 = g2 << 8 | this.bytes.next();
        0 === n2 && (c2 = 1);
        var v2 = h2 + u2, y2 = { ref: No.of(v2, g2), offset: p2, deleted: 0 === c2, inObjectStream: 2 === c2 };
        t3.push(y2);
      }
      return t3;
    }, t2.forStream = function(e2) {
      return new t2(e2);
    }, t2;
  })();
  var Rl = (function(t2) {
    function n2(e2, n3, r2, i2) {
      void 0 === n3 && (n3 = 1 / 0), void 0 === r2 && (r2 = false), void 0 === i2 && (i2 = false);
      var o2 = t2.call(this, wl.of(e2), Vo.create(), i2) || this;
      return o2.alreadyParsed = false, o2.parsedObjects = 0, o2.shouldWaitForTick = function() {
        return o2.parsedObjects += 1, o2.parsedObjects % o2.objectsPerTick == 0;
      }, o2.objectsPerTick = n3, o2.throwOnInvalidObject = r2, o2;
    }
    return e(n2, t2), n2.prototype.parseDocument = function() {
      return r(this, void 0, void 0, (function() {
        var t3, e2;
        return i(this, (function(n3) {
          switch (n3.label) {
            case 0:
              if (this.alreadyParsed) throw new Yn("PDFParser", "parseDocument");
              this.alreadyParsed = true, this.context.header = this.parseHeader(), n3.label = 1;
            case 1:
              return this.bytes.done() ? [3, 3] : [4, this.parseDocumentSection()];
            case 2:
              if (n3.sent(), (e2 = this.bytes.offset()) === t3) throw new yr(this.bytes.position());
              return t3 = e2, [3, 1];
            case 3:
              return this.maybeRecoverRoot(), this.context.lookup(No.of(0)) && (console.warn("Removing parsed object: 0 0 R"), this.context.delete(No.of(0))), [2, this.context];
          }
        }));
      }));
    }, n2.prototype.maybeRecoverRoot = function() {
      var t3 = function(t4) {
        return t4 instanceof zo && t4.lookup(Co.of("Type")) === Co.of("Catalog");
      };
      if (!t3(this.context.lookup(this.context.trailerInfo.Root))) for (var e2 = this.context.enumerateIndirectObjects(), n3 = 0, r2 = e2.length; n3 < r2; n3++) {
        var i2 = e2[n3], o2 = i2[0];
        t3(i2[1]) && (this.context.trailerInfo.Root = o2);
      }
    }, n2.prototype.parseHeader = function() {
      for (; !this.bytes.done(); ) {
        if (this.matchKeyword(Al.header)) {
          var t3 = this.parseRawInt();
          this.bytes.assertNext(wr.Period);
          var e2 = this.parseRawInt(), n3 = co.forVersion(t3, e2);
          return this.skipBinaryHeaderComment(), n3;
        }
        this.bytes.next();
      }
      throw new mr(this.bytes.position());
    }, n2.prototype.parseIndirectObjectHeader = function() {
      this.skipWhitespaceAndComments();
      var t3 = this.parseRawInt();
      this.skipWhitespaceAndComments();
      var e2 = this.parseRawInt();
      if (this.skipWhitespaceAndComments(), !this.matchKeyword(Al.obj)) throw new br(this.bytes.position(), Al.obj);
      return No.of(t3, e2);
    }, n2.prototype.matchIndirectObjectHeader = function() {
      var t3 = this.bytes.offset();
      try {
        return this.parseIndirectObjectHeader(), true;
      } catch (e2) {
        return this.bytes.moveTo(t3), false;
      }
    }, n2.prototype.parseIndirectObject = function() {
      return r(this, void 0, void 0, (function() {
        var t3, e2;
        return i(this, (function(n3) {
          switch (n3.label) {
            case 0:
              return t3 = this.parseIndirectObjectHeader(), this.skipWhitespaceAndComments(), e2 = this.parseObject(), this.skipWhitespaceAndComments(), this.matchKeyword(Al.endobj), e2 instanceof Oo && e2.dict.lookup(Co.of("Type")) === Co.of("ObjStm") ? [4, Tl.forStream(e2, this.shouldWaitForTick).parseIntoContext()] : [3, 2];
            case 1:
              return n3.sent(), [3, 3];
            case 2:
              e2 instanceof Oo && e2.dict.lookup(Co.of("Type")) === Co.of("XRef") ? Ol.forStream(e2).parseIntoContext() : this.context.assign(t3, e2), n3.label = 3;
            case 3:
              return [2, t3];
          }
        }));
      }));
    }, n2.prototype.tryToParseInvalidIndirectObject = function() {
      var t3 = this.bytes.position(), e2 = "Trying to parse invalid object: " + JSON.stringify(t3) + ")";
      if (this.throwOnInvalidObject) throw new Error(e2);
      console.warn(e2);
      var n3 = this.parseIndirectObjectHeader();
      console.warn("Invalid object ref: " + n3), this.skipWhitespaceAndComments();
      for (var r2 = this.bytes.offset(), i2 = true; !this.bytes.done() && (this.matchKeyword(Al.endobj) && (i2 = false), i2); ) this.bytes.next();
      if (i2) throw new pr(t3);
      var o2 = this.bytes.offset() - Al.endobj.length, a2 = Xo.of(this.bytes.slice(r2, o2));
      return this.context.assign(n3, a2), n3;
    }, n2.prototype.parseIndirectObjects = function() {
      return r(this, void 0, void 0, (function() {
        var t3;
        return i(this, (function(e2) {
          switch (e2.label) {
            case 0:
              this.skipWhitespaceAndComments(), e2.label = 1;
            case 1:
              if (this.bytes.done() || !dl[this.bytes.peek()]) return [3, 8];
              t3 = this.bytes.offset(), e2.label = 2;
            case 2:
              return e2.trys.push([2, 4, , 5]), [4, this.parseIndirectObject()];
            case 3:
              return e2.sent(), [3, 5];
            case 4:
              return e2.sent(), this.bytes.moveTo(t3), this.tryToParseInvalidIndirectObject(), [3, 5];
            case 5:
              return this.skipWhitespaceAndComments(), this.skipJibberish(), this.shouldWaitForTick() ? [4, Z()] : [3, 7];
            case 6:
              e2.sent(), e2.label = 7;
            case 7:
              return [3, 1];
            case 8:
              return [2];
          }
        }));
      }));
    }, n2.prototype.maybeParseCrossRefSection = function() {
      if (this.skipWhitespaceAndComments(), this.matchKeyword(Al.xref)) {
        this.skipWhitespaceAndComments();
        for (var t3 = -1, e2 = Ko.createEmpty(); !this.bytes.done() && dl[this.bytes.peek()]; ) {
          var n3 = this.parseRawInt();
          this.skipWhitespaceAndComments();
          var r2 = this.parseRawInt();
          this.skipWhitespaceAndComments();
          var i2 = this.bytes.peek();
          if (i2 === wr.n || i2 === wr.f) {
            var o2 = No.of(t3, r2);
            this.bytes.next() === wr.n ? e2.addEntry(o2, n3) : e2.addDeletedEntry(o2, n3), t3 += 1;
          } else t3 = n3;
          this.skipWhitespaceAndComments();
        }
        return e2;
      }
    }, n2.prototype.maybeParseTrailerDict = function() {
      if (this.skipWhitespaceAndComments(), this.matchKeyword(Al.trailer)) {
        this.skipWhitespaceAndComments();
        var t3 = this.parseDict(), e2 = this.context;
        e2.trailerInfo = { Root: t3.get(Co.of("Root")) || e2.trailerInfo.Root, Encrypt: t3.get(Co.of("Encrypt")) || e2.trailerInfo.Encrypt, Info: t3.get(Co.of("Info")) || e2.trailerInfo.Info, ID: t3.get(Co.of("ID")) || e2.trailerInfo.ID };
      }
    }, n2.prototype.maybeParseTrailer = function() {
      if (this.skipWhitespaceAndComments(), this.matchKeyword(Al.startxref)) {
        this.skipWhitespaceAndComments();
        var t3 = this.parseRawInt();
        return this.skipWhitespace(), this.matchKeyword(Al.eof), this.skipWhitespaceAndComments(), this.matchKeyword(Al.eof), this.skipWhitespaceAndComments(), Lo.forLastCrossRefSectionOffset(t3);
      }
    }, n2.prototype.parseDocumentSection = function() {
      return r(this, void 0, void 0, (function() {
        return i(this, (function(t3) {
          switch (t3.label) {
            case 0:
              return [4, this.parseIndirectObjects()];
            case 1:
              return t3.sent(), this.maybeParseCrossRefSection(), this.maybeParseTrailerDict(), this.maybeParseTrailer(), this.skipJibberish(), [2];
          }
        }));
      }));
    }, n2.prototype.skipJibberish = function() {
      for (this.skipWhitespaceAndComments(); !this.bytes.done(); ) {
        var t3 = this.bytes.offset(), e2 = this.bytes.peek();
        if (e2 >= wr.Space && e2 <= wr.Tilde && (this.matchKeyword(Al.xref) || this.matchKeyword(Al.trailer) || this.matchKeyword(Al.startxref) || this.matchIndirectObjectHeader())) {
          this.bytes.moveTo(t3);
          break;
        }
        this.bytes.next();
      }
    }, n2.prototype.skipBinaryHeaderComment = function() {
      this.skipWhitespaceAndComments();
      try {
        var t3 = this.bytes.offset();
        this.parseIndirectObjectHeader(), this.bytes.moveTo(t3);
      } catch (t4) {
        this.bytes.next(), this.skipWhitespaceAndComments();
      }
    }, n2.forBytesWithOptions = function(t3, e2, r2, i2) {
      return new n2(t3, e2, r2, i2);
    }, n2;
  })(zl);
  var Bl = function(t2) {
    return 1 << t2;
  };
  !(function(t2) {
    t2[t2.Invisible = Bl(0)] = "Invisible", t2[t2.Hidden = Bl(1)] = "Hidden", t2[t2.Print = Bl(2)] = "Print", t2[t2.NoZoom = Bl(3)] = "NoZoom", t2[t2.NoRotate = Bl(4)] = "NoRotate", t2[t2.NoView = Bl(5)] = "NoView", t2[t2.ReadOnly = Bl(6)] = "ReadOnly", t2[t2.Locked = Bl(7)] = "Locked", t2[t2.ToggleNoView = Bl(8)] = "ToggleNoView", t2[t2.LockedContents = Bl(9)] = "LockedContents";
  })(vl || (vl = {}));
  var Nl;
  var Pl = function(t2) {
    return t2 instanceof Co ? t2 : Co.of(t2);
  };
  var Dl = function(t2) {
    return t2 instanceof po ? t2 : po.of(t2);
  };
  var jl = function(t2) {
    return t2 instanceof po ? t2.asNumber() : t2;
  };
  !(function(t2) {
    t2.Degrees = "degrees", t2.Radians = "radians";
  })(Nl || (Nl = {}));
  var El;
  var Ml = function(t2) {
    return Pn(t2, "degreeAngle", ["number"]), { type: Nl.Degrees, angle: t2 };
  };
  var Ul = Nl.Radians;
  var Vl = Nl.Degrees;
  var Wl = function(t2) {
    return t2 * Math.PI / 180;
  };
  var ql = function(t2) {
    return 180 * t2 / Math.PI;
  };
  var Kl = function(t2) {
    return t2.type === Ul ? t2.angle : t2.type === Vl ? Wl(t2.angle) : pt("Invalid rotation: " + JSON.stringify(t2));
  };
  var Ll = function(t2) {
    return t2.type === Ul ? ql(t2.angle) : t2.type === Vl ? t2.angle : pt("Invalid rotation: " + JSON.stringify(t2));
  };
  var Gl = function(t2) {
    void 0 === t2 && (t2 = 0);
    var e2 = t2 / 90 % 4;
    return 0 === e2 ? 0 : 1 === e2 ? 90 : 2 === e2 ? 180 : 3 === e2 ? 270 : 0;
  };
  var Hl = function(t2, e2) {
    void 0 === e2 && (e2 = 0);
    var n2 = Gl(e2);
    return 90 === n2 || 270 === n2 ? { width: t2.height, height: t2.width } : { width: t2.width, height: t2.height };
  };
  var _l = function(t2, e2, n2) {
    void 0 === e2 && (e2 = 0), void 0 === n2 && (n2 = 0);
    var r2 = t2.x, i2 = t2.y, o2 = t2.width, a2 = t2.height, s2 = Gl(n2), h2 = e2 / 2;
    return 0 === s2 ? { x: r2 - h2, y: i2 - h2, width: o2, height: a2 } : 90 === s2 ? { x: r2 - a2 + h2, y: i2 - h2, width: a2, height: o2 } : 180 === s2 ? { x: r2 - o2 + h2, y: i2 - a2 + h2, width: o2, height: a2 } : 270 === s2 ? { x: r2 - h2, y: i2 - o2 + h2, width: a2, height: o2 } : { x: r2 - h2, y: i2 - h2, width: o2, height: a2 };
  };
  var Xl = function() {
    return Po.of(jo.ClipNonZero);
  };
  var Yl = Math.cos;
  var Jl = Math.sin;
  var Ql = Math.tan;
  var $l = function(t2, e2, n2, r2, i2, o2) {
    return Po.of(jo.ConcatTransformationMatrix, [Dl(t2), Dl(e2), Dl(n2), Dl(r2), Dl(i2), Dl(o2)]);
  };
  var tu = function(t2, e2) {
    return $l(1, 0, 0, 1, t2, e2);
  };
  var eu = function(t2, e2) {
    return $l(t2, 0, 0, e2, 0, 0);
  };
  var nu = function(t2) {
    return $l(Yl(jl(t2)), Jl(jl(t2)), -Jl(jl(t2)), Yl(jl(t2)), 0, 0);
  };
  var ru = function(t2) {
    return nu(Wl(jl(t2)));
  };
  var iu = function(t2, e2) {
    return $l(1, Ql(jl(t2)), Ql(jl(e2)), 1, 0, 0);
  };
  var au = function(t2, e2) {
    return Po.of(jo.SetLineDashPattern, ["[" + t2.map(Dl).join(" ") + "]", Dl(e2)]);
  };
  !(function(t2) {
    t2[t2.Butt = 0] = "Butt", t2[t2.Round = 1] = "Round", t2[t2.Projecting = 2] = "Projecting";
  })(El || (El = {}));
  var hu;
  var lu = function(t2) {
    return Po.of(jo.SetLineCapStyle, [Dl(t2)]);
  };
  !(function(t2) {
    t2[t2.Miter = 0] = "Miter", t2[t2.Round = 1] = "Round", t2[t2.Bevel = 2] = "Bevel";
  })(hu || (hu = {}));
  var uu;
  var du = function(t2) {
    return Po.of(jo.SetGraphicsStateParams, [Pl(t2)]);
  };
  var fu = function() {
    return Po.of(jo.PushGraphicsState);
  };
  var pu = function() {
    return Po.of(jo.PopGraphicsState);
  };
  var gu = function(t2) {
    return Po.of(jo.SetLineWidth, [Dl(t2)]);
  };
  var vu = function(t2, e2, n2, r2, i2, o2) {
    return Po.of(jo.AppendBezierCurve, [Dl(t2), Dl(e2), Dl(n2), Dl(r2), Dl(i2), Dl(o2)]);
  };
  var yu = function(t2, e2, n2, r2) {
    return Po.of(jo.CurveToReplicateInitialPoint, [Dl(t2), Dl(e2), Dl(n2), Dl(r2)]);
  };
  var mu = function() {
    return Po.of(jo.ClosePath);
  };
  var bu = function(t2, e2) {
    return Po.of(jo.MoveTo, [Dl(t2), Dl(e2)]);
  };
  var wu = function(t2, e2) {
    return Po.of(jo.LineTo, [Dl(t2), Dl(e2)]);
  };
  var Su = function() {
    return Po.of(jo.StrokePath);
  };
  var Fu = function() {
    return Po.of(jo.FillNonZero);
  };
  var Cu = function() {
    return Po.of(jo.FillNonZeroAndStroke);
  };
  var Au = function() {
    return Po.of(jo.EndPath);
  };
  var zu = function() {
    return Po.of(jo.NextLine);
  };
  var Ou = function(t2) {
    return Po.of(jo.ShowText, [t2]);
  };
  var Ru = function() {
    return Po.of(jo.BeginText);
  };
  var Bu = function() {
    return Po.of(jo.EndText);
  };
  var Nu = function(t2, e2) {
    return Po.of(jo.SetFontAndSize, [Pl(t2), Dl(e2)]);
  };
  var Eu = function(t2) {
    return Po.of(jo.SetTextLineHeight, [Dl(t2)]);
  };
  !(function(t2) {
    t2[t2.Fill = 0] = "Fill", t2[t2.Outline = 1] = "Outline", t2[t2.FillAndOutline = 2] = "FillAndOutline", t2[t2.Invisible = 3] = "Invisible", t2[t2.FillAndClip = 4] = "FillAndClip", t2[t2.OutlineAndClip = 5] = "OutlineAndClip", t2[t2.FillAndOutlineAndClip = 6] = "FillAndOutlineAndClip", t2[t2.Clip = 7] = "Clip";
  })(uu || (uu = {}));
  var Mu;
  var Vu = function(t2, e2, n2, r2, i2, o2) {
    return Po.of(jo.SetTextMatrix, [Dl(t2), Dl(e2), Dl(n2), Dl(r2), Dl(i2), Dl(o2)]);
  };
  var Wu = function(t2, e2, n2, r2, i2) {
    return Vu(Yl(jl(t2)), Jl(jl(t2)) + Ql(jl(e2)), -Jl(jl(t2)) + Ql(jl(n2)), Yl(jl(t2)), r2, i2);
  };
  var Ku = function(t2) {
    return Po.of(jo.DrawObject, [Pl(t2)]);
  };
  var Lu = function(t2) {
    return Po.of(jo.NonStrokingColorGray, [Dl(t2)]);
  };
  var Gu = function(t2) {
    return Po.of(jo.StrokingColorGray, [Dl(t2)]);
  };
  var Hu = function(t2, e2, n2) {
    return Po.of(jo.NonStrokingColorRgb, [Dl(t2), Dl(e2), Dl(n2)]);
  };
  var _u = function(t2, e2, n2) {
    return Po.of(jo.StrokingColorRgb, [Dl(t2), Dl(e2), Dl(n2)]);
  };
  var Xu = function(t2, e2, n2, r2) {
    return Po.of(jo.NonStrokingColorCmyk, [Dl(t2), Dl(e2), Dl(n2), Dl(r2)]);
  };
  var Zu = function(t2, e2, n2, r2) {
    return Po.of(jo.StrokingColorCmyk, [Dl(t2), Dl(e2), Dl(n2), Dl(r2)]);
  };
  var Yu = function(t2) {
    return Po.of(jo.BeginMarkedContent, [Pl(t2)]);
  };
  var Ju = function() {
    return Po.of(jo.EndMarkedContent);
  };
  !(function(t2) {
    t2.Grayscale = "Grayscale", t2.RGB = "RGB", t2.CMYK = "CMYK";
  })(Mu || (Mu = {}));
  var Qu;
  var $u = function(t2) {
    return En(t2, "gray", 0, 1), { type: Mu.Grayscale, gray: t2 };
  };
  var tc = function(t2, e2, n2) {
    return En(t2, "red", 0, 1), En(e2, "green", 0, 1), En(n2, "blue", 0, 1), { type: Mu.RGB, red: t2, green: e2, blue: n2 };
  };
  var ec = function(t2, e2, n2, r2) {
    return En(t2, "cyan", 0, 1), En(e2, "magenta", 0, 1), En(n2, "yellow", 0, 1), En(r2, "key", 0, 1), { type: Mu.CMYK, cyan: t2, magenta: e2, yellow: n2, key: r2 };
  };
  var nc = Mu.Grayscale;
  var rc = Mu.RGB;
  var ic = Mu.CMYK;
  var oc = function(t2) {
    return t2.type === nc ? Lu(t2.gray) : t2.type === rc ? Hu(t2.red, t2.green, t2.blue) : t2.type === ic ? Xu(t2.cyan, t2.magenta, t2.yellow, t2.key) : pt("Invalid color: " + JSON.stringify(t2));
  };
  var ac = function(t2) {
    return t2.type === nc ? Gu(t2.gray) : t2.type === rc ? _u(t2.red, t2.green, t2.blue) : t2.type === ic ? Zu(t2.cyan, t2.magenta, t2.yellow, t2.key) : pt("Invalid color: " + JSON.stringify(t2));
  };
  var sc = function(t2, e2) {
    return void 0 === e2 && (e2 = 1), 1 === (null == t2 ? void 0 : t2.length) ? $u(t2[0] * e2) : 3 === (null == t2 ? void 0 : t2.length) ? tc(t2[0] * e2, t2[1] * e2, t2[2] * e2) : 4 === (null == t2 ? void 0 : t2.length) ? ec(t2[0] * e2, t2[1] * e2, t2[2] * e2, t2[3] * e2) : void 0;
  };
  var hc = function(t2) {
    return t2.type === nc ? [t2.gray] : t2.type === rc ? [t2.red, t2.green, t2.blue] : t2.type === ic ? [t2.cyan, t2.magenta, t2.yellow, t2.key] : pt("Invalid color: " + JSON.stringify(t2));
  };
  var lc = 0;
  var uc = 0;
  var cc = 0;
  var dc = 0;
  var fc = 0;
  var pc = 0;
  var gc = /* @__PURE__ */ new Map([["A", 7], ["a", 7], ["C", 6], ["c", 6], ["H", 1], ["h", 1], ["L", 2], ["l", 2], ["M", 2], ["m", 2], ["Q", 4], ["q", 4], ["S", 4], ["s", 4], ["T", 2], ["t", 2], ["V", 1], ["v", 1], ["Z", 0], ["z", 0]]);
  var vc = { M: function(t2) {
    return lc = t2[0], uc = t2[1], cc = dc = null, fc = lc, pc = uc, bu(lc, uc);
  }, m: function(t2) {
    return lc += t2[0], uc += t2[1], cc = dc = null, fc = lc, pc = uc, bu(lc, uc);
  }, C: function(t2) {
    return lc = t2[4], uc = t2[5], cc = t2[2], dc = t2[3], vu(t2[0], t2[1], t2[2], t2[3], t2[4], t2[5]);
  }, c: function(t2) {
    var e2 = vu(t2[0] + lc, t2[1] + uc, t2[2] + lc, t2[3] + uc, t2[4] + lc, t2[5] + uc);
    return cc = lc + t2[2], dc = uc + t2[3], lc += t2[4], uc += t2[5], e2;
  }, S: function(t2) {
    null !== cc && null !== dc || (cc = lc, dc = uc);
    var e2 = vu(lc - (cc - lc), uc - (dc - uc), t2[0], t2[1], t2[2], t2[3]);
    return cc = t2[0], dc = t2[1], lc = t2[2], uc = t2[3], e2;
  }, s: function(t2) {
    null !== cc && null !== dc || (cc = lc, dc = uc);
    var e2 = vu(lc - (cc - lc), uc - (dc - uc), lc + t2[0], uc + t2[1], lc + t2[2], uc + t2[3]);
    return cc = lc + t2[0], dc = uc + t2[1], lc += t2[2], uc += t2[3], e2;
  }, Q: function(t2) {
    return cc = t2[0], dc = t2[1], lc = t2[2], uc = t2[3], yu(t2[0], t2[1], lc, uc);
  }, q: function(t2) {
    var e2 = yu(t2[0] + lc, t2[1] + uc, t2[2] + lc, t2[3] + uc);
    return cc = lc + t2[0], dc = uc + t2[1], lc += t2[2], uc += t2[3], e2;
  }, T: function(t2) {
    null === cc || null === dc ? (cc = lc, dc = uc) : (cc = lc - (cc - lc), dc = uc - (dc - uc));
    var e2 = yu(cc, dc, t2[0], t2[1]);
    return cc = lc - (cc - lc), dc = uc - (dc - uc), lc = t2[0], uc = t2[1], e2;
  }, t: function(t2) {
    null === cc || null === dc ? (cc = lc, dc = uc) : (cc = lc - (cc - lc), dc = uc - (dc - uc));
    var e2 = yu(cc, dc, lc + t2[0], uc + t2[1]);
    return lc += t2[0], uc += t2[1], e2;
  }, A: function(t2) {
    var e2 = yc(lc, uc, t2);
    return lc = t2[5], uc = t2[6], e2;
  }, a: function(t2) {
    t2[5] += lc, t2[6] += uc;
    var e2 = yc(lc, uc, t2);
    return lc = t2[5], uc = t2[6], e2;
  }, L: function(t2) {
    return lc = t2[0], uc = t2[1], cc = dc = null, wu(lc, uc);
  }, l: function(t2) {
    return lc += t2[0], uc += t2[1], cc = dc = null, wu(lc, uc);
  }, H: function(t2) {
    return lc = t2[0], cc = dc = null, wu(lc, uc);
  }, h: function(t2) {
    return lc += t2[0], cc = dc = null, wu(lc, uc);
  }, V: function(t2) {
    return uc = t2[0], cc = dc = null, wu(lc, uc);
  }, v: function(t2) {
    return uc += t2[0], cc = dc = null, wu(lc, uc);
  }, Z: function() {
    var t2 = mu();
    return lc = fc, uc = pc, t2;
  }, z: function() {
    var t2 = mu();
    return lc = fc, uc = pc, t2;
  } };
  var yc = function(t2, e2, n2) {
    for (var r2 = n2[0], i2 = n2[1], o2 = n2[2], a2 = n2[3], s2 = n2[4], h2 = n2[5], l2 = n2[6], u2 = [], c2 = 0, d2 = mc(h2, l2, r2, i2, a2, s2, o2, t2, e2); c2 < d2.length; c2++) {
      var f2 = d2[c2], p2 = bc.apply(void 0, f2);
      u2.push(vu.apply(void 0, p2));
    }
    return u2;
  };
  var mc = function(t2, e2, n2, r2, i2, o2, a2, s2, h2) {
    var l2 = a2 * (Math.PI / 180), u2 = Math.sin(l2), c2 = Math.cos(l2);
    n2 = Math.abs(n2), r2 = Math.abs(r2);
    var d2 = (cc = c2 * (s2 - t2) * 0.5 + u2 * (h2 - e2) * 0.5) * cc / (n2 * n2) + (dc = c2 * (h2 - e2) * 0.5 - u2 * (s2 - t2) * 0.5) * dc / (r2 * r2);
    d2 > 1 && (n2 *= d2 = Math.sqrt(d2), r2 *= d2);
    var f2 = c2 / n2, p2 = u2 / n2, g2 = -u2 / r2, v2 = c2 / r2, y2 = f2 * s2 + p2 * h2, m2 = g2 * s2 + v2 * h2, b2 = f2 * t2 + p2 * e2, w2 = g2 * t2 + v2 * e2, x2 = 1 / ((b2 - y2) * (b2 - y2) + (w2 - m2) * (w2 - m2)) - 0.25;
    x2 < 0 && (x2 = 0);
    var k = Math.sqrt(x2);
    o2 === i2 && (k = -k);
    var S2 = 0.5 * (y2 + b2) - k * (w2 - m2), F2 = 0.5 * (m2 + w2) + k * (b2 - y2), C2 = Math.atan2(m2 - F2, y2 - S2), A = Math.atan2(w2 - F2, b2 - S2) - C2;
    A < 0 && 1 === o2 ? A += 2 * Math.PI : A > 0 && 0 === o2 && (A -= 2 * Math.PI);
    for (var z2 = Math.ceil(Math.abs(A / (0.5 * Math.PI + 1e-3))), T2 = [], O2 = 0; O2 < z2; O2++) {
      var R2 = C2 + O2 * A / z2, B2 = C2 + (O2 + 1) * A / z2;
      T2[O2] = [S2, F2, R2, B2, n2, r2, u2, c2];
    }
    return T2;
  };
  var bc = function(t2, e2, n2, r2, i2, o2, a2, s2) {
    var h2 = s2 * i2, l2 = -a2 * o2, u2 = a2 * i2, c2 = s2 * o2, d2 = 0.5 * (r2 - n2), f2 = 8 / 3 * Math.sin(0.5 * d2) * Math.sin(0.5 * d2) / Math.sin(d2), p2 = t2 + Math.cos(n2) - f2 * Math.sin(n2), g2 = e2 + Math.sin(n2) + f2 * Math.cos(n2), v2 = t2 + Math.cos(r2), y2 = e2 + Math.sin(r2), m2 = v2 + f2 * Math.sin(r2), b2 = y2 - f2 * Math.cos(r2);
    return [h2 * p2 + l2 * g2, u2 * p2 + c2 * g2, h2 * m2 + l2 * b2, u2 * m2 + c2 * b2, h2 * v2 + l2 * y2, u2 * v2 + c2 * y2];
  };
  var wc = function(t2) {
    return (function(t3) {
      lc = uc = cc = dc = fc = pc = 0;
      for (var e2 = [], n2 = 0; n2 < t3.length; n2++) {
        var r2 = t3[n2];
        if (r2.cmd && "function" == typeof vc[r2.cmd]) {
          var i2 = vc[r2.cmd](r2.args);
          Array.isArray(i2) ? e2 = e2.concat(i2) : e2.push(i2);
        }
      }
      return e2;
    })((function(t3) {
      for (var e2, n2 = [], r2 = [], i2 = "", o2 = false, a2 = 0, s2 = 0, h2 = t3; s2 < h2.length; s2++) {
        var l2 = h2[s2];
        if (gc.has(l2)) a2 = gc.get(l2), e2 && (i2.length > 0 && (r2[r2.length] = +i2), n2[n2.length] = { cmd: e2, args: r2 }, r2 = [], i2 = "", o2 = false), e2 = l2;
        else if ([" ", ","].includes(l2) || "-" === l2 && i2.length > 0 && "e" !== i2[i2.length - 1] || "." === l2 && o2) {
          if (0 === i2.length) continue;
          r2.length === a2 ? (n2[n2.length] = { cmd: e2, args: r2 }, r2 = [+i2], "M" === e2 && (e2 = "L"), "m" === e2 && (e2 = "l")) : r2[r2.length] = +i2, o2 = "." === l2, i2 = ["-", "."].includes(l2) ? l2 : "";
        } else i2 += l2, "." === l2 && (o2 = true);
      }
      return i2.length > 0 && (r2.length === a2 ? (n2[n2.length] = { cmd: e2, args: r2 }, r2 = [+i2], "M" === e2 && (e2 = "L"), "m" === e2 && (e2 = "l")) : r2[r2.length] = +i2), n2[n2.length] = { cmd: e2, args: r2 }, n2;
    })(t2));
  };
  var kc = function(t2, e2) {
    for (var n2 = [fu(), e2.graphicsState && du(e2.graphicsState), Ru(), oc(e2.color), Nu(e2.font, e2.size), Eu(e2.lineHeight), Wu(Kl(e2.rotate), Kl(e2.xSkew), Kl(e2.ySkew), e2.x, e2.y)].filter(Boolean), r2 = 0, i2 = t2.length; r2 < i2; r2++) n2.push(Ou(t2[r2]), zu());
    return n2.push(Bu(), pu()), n2;
  };
  var Sc = function(t2, e2) {
    return [fu(), e2.graphicsState && du(e2.graphicsState), tu(e2.x, e2.y), nu(Kl(e2.rotate)), eu(e2.width, e2.height), iu(Kl(e2.xSkew), Kl(e2.ySkew)), Ku(t2), pu()].filter(Boolean);
  };
  var Fc = function(t2, e2) {
    return [fu(), e2.graphicsState && du(e2.graphicsState), tu(e2.x, e2.y), nu(Kl(e2.rotate)), eu(e2.xScale, e2.yScale), iu(Kl(e2.xSkew), Kl(e2.ySkew)), Ku(t2), pu()].filter(Boolean);
  };
  var Cc = function(t2) {
    var e2, n2;
    return [fu(), t2.graphicsState && du(t2.graphicsState), t2.color && ac(t2.color), gu(t2.thickness), au(null !== (e2 = t2.dashArray) && void 0 !== e2 ? e2 : [], null !== (n2 = t2.dashPhase) && void 0 !== n2 ? n2 : 0), bu(t2.start.x, t2.start.y), t2.lineCap && lu(t2.lineCap), bu(t2.start.x, t2.start.y), wu(t2.end.x, t2.end.y), Su(), pu()].filter(Boolean);
  };
  var Ac = function(t2) {
    var e2, n2;
    return [fu(), t2.graphicsState && du(t2.graphicsState), t2.color && oc(t2.color), t2.borderColor && ac(t2.borderColor), gu(t2.borderWidth), t2.borderLineCap && lu(t2.borderLineCap), au(null !== (e2 = t2.borderDashArray) && void 0 !== e2 ? e2 : [], null !== (n2 = t2.borderDashPhase) && void 0 !== n2 ? n2 : 0), tu(t2.x, t2.y), nu(Kl(t2.rotate)), iu(Kl(t2.xSkew), Kl(t2.ySkew)), bu(0, 0), wu(0, t2.height), wu(t2.width, t2.height), wu(t2.width, 0), mu(), t2.color && t2.borderWidth ? Cu() : t2.color ? Fu() : t2.borderColor ? Su() : mu(), pu()].filter(Boolean);
  };
  var zc = (Math.sqrt(2) - 1) / 3 * 4;
  var Tc = function(t2) {
    var e2 = jl(t2.x), n2 = jl(t2.y), r2 = jl(t2.xScale), i2 = jl(t2.yScale), o2 = r2 * zc, a2 = i2 * zc, s2 = (e2 -= r2) + 2 * r2, h2 = (n2 -= i2) + 2 * i2, l2 = e2 + r2, u2 = n2 + i2;
    return [fu(), bu(e2, u2), vu(e2, u2 - a2, l2 - o2, n2, l2, n2), vu(l2 + o2, n2, s2, u2 - a2, s2, u2), vu(s2, u2 + a2, l2 + o2, h2, l2, h2), vu(l2 - o2, h2, e2, u2 + a2, e2, u2), pu()];
  };
  var Oc = function(t2) {
    var e2, n2, r2, i2, a2, s2, h2, l2, u2, c2, d2, f2, p2, g2, v2, y2;
    return o([fu(), t2.graphicsState && du(t2.graphicsState), t2.color && oc(t2.color), t2.borderColor && ac(t2.borderColor), gu(t2.borderWidth), t2.borderLineCap && lu(t2.borderLineCap), au(null !== (e2 = t2.borderDashArray) && void 0 !== e2 ? e2 : [], null !== (n2 = t2.borderDashPhase) && void 0 !== n2 ? n2 : 0)], void 0 === t2.rotate ? Tc({ x: t2.x, y: t2.y, xScale: t2.xScale, yScale: t2.yScale }) : (i2 = { x: t2.x, y: t2.y, xScale: t2.xScale, yScale: t2.yScale, rotate: null !== (r2 = t2.rotate) && void 0 !== r2 ? r2 : Ml(0) }, a2 = jl(i2.x), s2 = jl(i2.y), h2 = jl(i2.xScale), l2 = jl(i2.yScale), u2 = -h2, c2 = -l2, d2 = h2 * zc, f2 = l2 * zc, p2 = u2 + 2 * h2, g2 = c2 + 2 * l2, v2 = u2 + h2, y2 = c2 + l2, [tu(a2, s2), nu(Kl(i2.rotate)), bu(u2, y2), vu(u2, y2 - f2, v2 - d2, c2, v2, c2), vu(v2 + d2, c2, p2, y2 - f2, p2, y2), vu(p2, y2 + f2, v2 + d2, g2, v2, g2), vu(v2 - d2, g2, u2, y2 + f2, u2, y2)]), [t2.color && t2.borderWidth ? Cu() : t2.color ? Fu() : t2.borderColor ? Su() : mu(), pu()]).filter(Boolean);
  };
  var Rc = function(t2, e2) {
    var n2, r2, i2;
    return o([fu(), e2.graphicsState && du(e2.graphicsState), tu(e2.x, e2.y), nu(Kl(null !== (n2 = e2.rotate) && void 0 !== n2 ? n2 : Ml(0))), e2.scale ? eu(e2.scale, -e2.scale) : eu(1, -1), e2.color && oc(e2.color), e2.borderColor && ac(e2.borderColor), e2.borderWidth && gu(e2.borderWidth), e2.borderLineCap && lu(e2.borderLineCap), au(null !== (r2 = e2.borderDashArray) && void 0 !== r2 ? r2 : [], null !== (i2 = e2.borderDashPhase) && void 0 !== i2 ? i2 : 0)], wc(t2), [e2.color && e2.borderWidth ? Cu() : e2.color ? Fu() : e2.borderColor ? Su() : mu(), pu()]).filter(Boolean);
  };
  var Bc = function(t2) {
    var e2 = jl(t2.size);
    return [fu(), t2.color && ac(t2.color), gu(t2.thickness), tu(t2.x, t2.y), bu(-0.675 * e2, (0.3995 / 0.965 - 0.49) * e2), wu(-0.25 * e2, -0.49 * e2), wu(0.69 * e2, 0.475 * e2), Su(), pu()].filter(Boolean);
  };
  var Nc = function(t2) {
    return 0 === t2.rotation ? [tu(0, 0), ru(0)] : 90 === t2.rotation ? [tu(t2.width, 0), ru(90)] : 180 === t2.rotation ? [tu(t2.width, t2.height), ru(180)] : 270 === t2.rotation ? [tu(0, t2.height), ru(270)] : [];
  };
  var Pc = function(t2) {
    var e2 = Ac({ x: t2.x, y: t2.y, width: t2.width, height: t2.height, borderWidth: t2.borderWidth, color: t2.color, borderColor: t2.borderColor, rotate: Ml(0), xSkew: Ml(0), ySkew: Ml(0) });
    if (!t2.filled) return e2;
    var n2 = jl(t2.width), r2 = jl(t2.height), i2 = Math.min(n2, r2) / 2, a2 = Bc({ x: n2 / 2, y: r2 / 2, size: i2, thickness: t2.thickness, color: t2.markColor });
    return o([fu()], e2, a2, [pu()]);
  };
  var Dc = function(t2) {
    var e2 = jl(t2.width), n2 = jl(t2.height), r2 = Math.min(e2, n2) / 2, i2 = Oc({ x: t2.x, y: t2.y, xScale: r2, yScale: r2, color: t2.color, borderColor: t2.borderColor, borderWidth: t2.borderWidth });
    if (!t2.filled) return i2;
    var a2 = Oc({ x: t2.x, y: t2.y, xScale: 0.45 * r2, yScale: 0.45 * r2, color: t2.dotColor, borderColor: void 0, borderWidth: 0 });
    return o([fu()], i2, a2, [pu()]);
  };
  var jc = function(t2) {
    var e2 = jl(t2.x), n2 = jl(t2.y), r2 = jl(t2.width), i2 = jl(t2.height), a2 = Ac({ x: e2, y: n2, width: r2, height: i2, borderWidth: t2.borderWidth, color: t2.color, borderColor: t2.borderColor, rotate: Ml(0), xSkew: Ml(0), ySkew: Ml(0) }), s2 = Ec(t2.textLines, { color: t2.textColor, font: t2.font, size: t2.fontSize, rotate: Ml(0), xSkew: Ml(0), ySkew: Ml(0) });
    return o([fu()], a2, s2, [pu()]);
  };
  var Ec = function(t2, e2) {
    for (var n2 = [Ru(), oc(e2.color), Nu(e2.font, e2.size)], r2 = 0, i2 = t2.length; r2 < i2; r2++) {
      var o2 = t2[r2], a2 = o2.encoded, s2 = o2.x, h2 = o2.y;
      n2.push(Wu(Kl(e2.rotate), Kl(e2.xSkew), Kl(e2.ySkew), s2, h2), Ou(a2));
    }
    return n2.push(Bu()), n2;
  };
  var Ic = function(t2) {
    var e2 = jl(t2.x), n2 = jl(t2.y), r2 = jl(t2.width), i2 = jl(t2.height), a2 = jl(t2.borderWidth), s2 = jl(t2.padding), h2 = e2 + a2 / 2 + s2, l2 = n2 + a2 / 2 + s2, u2 = r2 - 2 * (a2 / 2 + s2), c2 = i2 - 2 * (a2 / 2 + s2), d2 = [bu(h2, l2), wu(h2, l2 + c2), wu(h2 + u2, l2 + c2), wu(h2 + u2, l2), mu(), Xl(), Au()], f2 = Ac({ x: e2, y: n2, width: r2, height: i2, borderWidth: t2.borderWidth, color: t2.color, borderColor: t2.borderColor, rotate: Ml(0), xSkew: Ml(0), ySkew: Ml(0) }), p2 = Ec(t2.textLines, { color: t2.textColor, font: t2.font, size: t2.fontSize, rotate: Ml(0), xSkew: Ml(0), ySkew: Ml(0) }), g2 = o([Yu("Tx"), fu()], p2, [pu(), Ju()]);
    return o([fu()], f2, d2, g2, [pu()]);
  };
  var Mc = function(t2) {
    for (var e2 = jl(t2.x), n2 = jl(t2.y), r2 = jl(t2.width), i2 = jl(t2.height), a2 = jl(t2.lineHeight), s2 = jl(t2.borderWidth), h2 = jl(t2.padding), l2 = e2 + s2 / 2 + h2, u2 = n2 + s2 / 2 + h2, c2 = r2 - 2 * (s2 / 2 + h2), d2 = i2 - 2 * (s2 / 2 + h2), f2 = [bu(l2, u2), wu(l2, u2 + d2), wu(l2 + c2, u2 + d2), wu(l2 + c2, u2), mu(), Xl(), Au()], p2 = Ac({ x: e2, y: n2, width: r2, height: i2, borderWidth: t2.borderWidth, color: t2.color, borderColor: t2.borderColor, rotate: Ml(0), xSkew: Ml(0), ySkew: Ml(0) }), g2 = [], v2 = 0, y2 = t2.selectedLines.length; v2 < y2; v2++) {
      var m2 = t2.textLines[t2.selectedLines[v2]];
      g2.push.apply(g2, Ac({ x: m2.x - h2, y: m2.y - (a2 - m2.height) / 2, width: r2 - s2, height: m2.height + (a2 - m2.height) / 2, borderWidth: 0, color: t2.selectedColor, borderColor: void 0, rotate: Ml(0), xSkew: Ml(0), ySkew: Ml(0) }));
    }
    var b2 = Ec(t2.textLines, { color: t2.textColor, font: t2.font, size: t2.fontSize, rotate: Ml(0), xSkew: Ml(0), ySkew: Ml(0) }), w2 = o([Yu("Tx"), fu()], b2, [pu(), Ju()]);
    return o([fu()], p2, g2, f2, w2, [pu()]);
  };
  var Uc = (function(t2) {
    function n2() {
      return t2.call(this, "Input document to `PDFDocument.load` is encrypted. You can use `PDFDocument.load(..., { ignoreEncryption: true })` if you wish to load the document anyways.") || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var Vc = (function(t2) {
    function n2() {
      return t2.call(this, "Input to `PDFDocument.embedFont` was a custom font, but no `fontkit` instance was found. You must register a `fontkit` instance with `PDFDocument.registerFontkit(...)` before embedding custom fonts.") || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var Wc = (function(t2) {
    function n2() {
      return t2.call(this, "A `page` passed to `PDFDocument.addPage` or `PDFDocument.insertPage` was from a different (foreign) PDF document. If you want to copy pages from one PDFDocument to another, you must use `PDFDocument.copyPages(...)` to copy the pages before adding or inserting them.") || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var qc = (function(t2) {
    function n2() {
      return t2.call(this, "PDFDocument has no pages so `PDFDocument.removePage` cannot be called") || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var Kc = (function(t2) {
    function n2(e2) {
      var n3 = 'PDFDocument has no form field with the name "' + e2 + '"';
      return t2.call(this, n3) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var Lc = (function(t2) {
    function n2(e2, n3, r2) {
      var i2, o2, a2 = 'Expected field "' + e2 + '" to be of type ' + (null == n3 ? void 0 : n3.name) + ", but it is actually of type " + (null !== (o2 = null === (i2 = null == r2 ? void 0 : r2.constructor) || void 0 === i2 ? void 0 : i2.name) && void 0 !== o2 ? o2 : r2);
      return t2.call(this, a2) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var Gc = (function(t2) {
    function n2(e2) {
      var n3 = 'Failed to select check box due to missing onValue: "' + e2 + '"';
      return t2.call(this, n3) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var Hc = (function(t2) {
    function n2(e2) {
      var n3 = 'A field already exists with the specified name: "' + e2 + '"';
      return t2.call(this, n3) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var _c = (function(t2) {
    function n2(e2) {
      var n3 = 'Field name contains invalid component: "' + e2 + '"';
      return t2.call(this, n3) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var Xc = (function(t2) {
    function n2(e2) {
      var n3 = 'A non-terminal field already exists with the specified name: "' + e2 + '"';
      return t2.call(this, n3) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var Zc = (function(t2) {
    function n2(e2) {
      var n3 = "Reading rich text fields is not supported: Attempted to read rich text field: " + e2;
      return t2.call(this, n3) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var Yc = (function(t2) {
    function n2(e2, n3) {
      var r2 = "Failed to layout combed text as lineLength=" + e2 + " is greater than cellCount=" + n3;
      return t2.call(this, r2) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var Jc = (function(t2) {
    function n2(e2, n3, r2) {
      var i2 = "Attempted to set text with length=" + e2 + " for TextField with maxLength=" + n3 + " and name=" + r2;
      return t2.call(this, i2) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  var Qc = (function(t2) {
    function n2(e2, n3, r2) {
      var i2 = "Attempted to set maxLength=" + n3 + ", which is less than " + e2 + ", the length of this field's current value (name=" + r2 + ")";
      return t2.call(this, i2) || this;
    }
    return e(n2, t2), n2;
  })(Error);
  !(function(t2) {
    t2[t2.Left = 0] = "Left", t2[t2.Center = 1] = "Center", t2[t2.Right = 2] = "Right";
  })(Qu || (Qu = {}));
  var $c;
  var td = function(t2, e2, n2, r2) {
    void 0 === r2 && (r2 = false);
    for (var i2 = 4; i2 < 500; ) {
      for (var o2 = 0, a2 = 0, s2 = t2.length; a2 < s2; a2++) {
        o2 += 1;
        for (var h2 = t2[a2].split(" "), l2 = n2.width, u2 = 0, c2 = h2.length; u2 < c2; u2++) {
          var d2 = u2 === c2 - 1 ? h2[u2] : h2[u2] + " ", f2 = e2.widthOfTextAtSize(d2, i2);
          (l2 -= f2) <= 0 && (o2 += 1, l2 = n2.width - f2);
        }
      }
      if (!r2 && o2 > t2.length) return i2 - 1;
      var p2 = e2.heightAtSize(i2);
      if ((p2 + 0.2 * p2) * o2 > Math.abs(n2.height)) return i2 - 1;
      i2 += 1;
    }
    return i2;
  };
  var ed = function(t2) {
    for (var e2 = t2.length; e2 > 0; e2--) if (/\s/.test(t2[e2])) return e2;
  };
  var nd = function(t2, e2, n2, r2) {
    for (var i2, o2 = t2.length; o2 > 0; ) {
      var a2 = t2.substring(0, o2), s2 = n2.encodeText(a2), h2 = n2.widthOfTextAtSize(a2, r2);
      if (h2 < e2) return { line: a2, encoded: s2, width: h2, remainder: t2.substring(o2) || void 0 };
      o2 = null !== (i2 = ed(a2)) && void 0 !== i2 ? i2 : 0;
    }
    return { line: t2, encoded: n2.encodeText(t2), width: n2.widthOfTextAtSize(t2, r2), remainder: void 0 };
  };
  var rd = function(t2, e2) {
    var n2 = e2.alignment, r2 = e2.fontSize, i2 = e2.font, o2 = e2.bounds, a2 = T(F(t2));
    void 0 !== r2 && 0 !== r2 || (r2 = td(a2, i2, o2, true));
    for (var s2 = i2.heightAtSize(r2), h2 = s2 + 0.2 * s2, l2 = [], u2 = o2.x, c2 = o2.y, d2 = o2.x + o2.width, f2 = o2.y + o2.height, p2 = o2.y + o2.height, g2 = 0, v2 = a2.length; g2 < v2; g2++) for (var y2 = a2[g2]; void 0 !== y2; ) {
      var m2 = nd(y2, o2.width, i2, r2), b2 = m2.line, w2 = m2.encoded, x2 = m2.width, k = m2.remainder, S2 = n2 === Qu.Left ? o2.x : n2 === Qu.Center ? o2.x + o2.width / 2 - x2 / 2 : n2 === Qu.Right ? o2.x + o2.width - x2 : o2.x;
      S2 < u2 && (u2 = S2), (p2 -= h2) < c2 && (c2 = p2), S2 + x2 > d2 && (d2 = S2 + x2), p2 + s2 > f2 && (f2 = p2 + s2), l2.push({ text: b2, encoded: w2, width: x2, height: s2, x: S2, y: p2 }), y2 = null == k ? void 0 : k.trim();
    }
    return { fontSize: r2, lineHeight: h2, lines: l2, bounds: { x: u2, y: c2, width: d2 - u2, height: f2 - c2 } };
  };
  var id = function(t2, e2) {
    var n2 = e2.fontSize, r2 = e2.font, i2 = e2.bounds, o2 = e2.cellCount, a2 = O(F(t2));
    if (a2.length > o2) throw new Yc(a2.length, o2);
    void 0 !== n2 && 0 !== n2 || (n2 = (function(t3, e3, n3, r3) {
      for (var i3 = n3.width / r3, o3 = n3.height, a3 = 4, s3 = B(t3); a3 < 500; ) {
        for (var h3 = 0, l3 = s3.length; h3 < l3; h3++) {
          var u3 = s3[h3];
          if (e3.widthOfTextAtSize(u3, a3) > 0.75 * i3) return a3 - 1;
        }
        if (e3.heightAtSize(a3, { descender: false }) > o3) return a3 - 1;
        a3 += 1;
      }
      return a3;
    })(a2, r2, i2, o2));
    for (var s2 = i2.width / o2, h2 = r2.heightAtSize(n2, { descender: false }), l2 = i2.y + (i2.height / 2 - h2 / 2), u2 = [], c2 = i2.x, d2 = i2.y, f2 = i2.x + i2.width, p2 = i2.y + i2.height, g2 = 0, v2 = 0; g2 < o2; ) {
      var y2 = R(a2, v2), m2 = y2[0], b2 = y2[1], w2 = r2.encodeText(m2), x2 = r2.widthOfTextAtSize(m2, n2), k = i2.x + (s2 * g2 + s2 / 2) - x2 / 2;
      k < c2 && (c2 = k), l2 < d2 && (d2 = l2), k + x2 > f2 && (f2 = k + x2), l2 + h2 > p2 && (p2 = l2 + h2), u2.push({ text: a2, encoded: w2, width: x2, height: h2, x: k, y: l2 }), g2 += 1, v2 += b2;
    }
    return { fontSize: n2, cells: u2, bounds: { x: c2, y: d2, width: f2 - c2, height: p2 - d2 } };
  };
  var od = function(t2, e2) {
    var n2 = e2.alignment, r2 = e2.fontSize, i2 = e2.font, o2 = e2.bounds, a2 = O(F(t2));
    void 0 !== r2 && 0 !== r2 || (r2 = td([a2], i2, o2));
    var s2 = i2.encodeText(a2), h2 = i2.widthOfTextAtSize(a2, r2), l2 = i2.heightAtSize(r2, { descender: false }), u2 = n2 === Qu.Left ? o2.x : n2 === Qu.Center ? o2.x + o2.width / 2 - h2 / 2 : n2 === Qu.Right ? o2.x + o2.width - h2 : o2.x, c2 = o2.y + (o2.height / 2 - l2 / 2);
    return { fontSize: r2, line: { text: a2, encoded: s2, width: h2, height: l2, x: u2, y: c2 }, bounds: { x: u2, y: c2, width: h2, height: l2 } };
  };
  var ad = function(t2) {
    return "normal" in t2 ? t2 : { normal: t2 };
  };
  var sd = /\/([^\0\t\n\f\r\ ]+)[\0\t\n\f\r\ ]+(\d*\.\d+|\d+)[\0\t\n\f\r\ ]+Tf/;
  var hd = function(t2) {
    var e2, n2, r2 = null !== (e2 = t2.getDefaultAppearance()) && void 0 !== e2 ? e2 : "", i2 = null !== (n2 = j(r2, sd).match) && void 0 !== n2 ? n2 : [], o2 = Number(i2[2]);
    return isFinite(o2) ? o2 : void 0;
  };
  var ld = /(\d*\.\d+|\d+)[\0\t\n\f\r\ ]*(\d*\.\d+|\d+)?[\0\t\n\f\r\ ]*(\d*\.\d+|\d+)?[\0\t\n\f\r\ ]*(\d*\.\d+|\d+)?[\0\t\n\f\r\ ]+(g|rg|k)/;
  var ud = function(t2) {
    var e2, n2 = null !== (e2 = t2.getDefaultAppearance()) && void 0 !== e2 ? e2 : "", r2 = j(n2, ld).match, i2 = null != r2 ? r2 : [], o2 = i2[1], a2 = i2[2], s2 = i2[3], h2 = i2[4], l2 = i2[5];
    return "g" === l2 && o2 ? $u(Number(o2)) : "rg" === l2 && o2 && a2 && s2 ? tc(Number(o2), Number(a2), Number(s2)) : "k" === l2 && o2 && a2 && s2 && h2 ? ec(Number(o2), Number(a2), Number(s2), Number(h2)) : void 0;
  };
  var cd = function(t2, e2, n2, r2) {
    var i2;
    void 0 === r2 && (r2 = 0);
    var o2 = [oc(e2).toString(), Nu(null !== (i2 = null == n2 ? void 0 : n2.name) && void 0 !== i2 ? i2 : "dummy__noop", r2).toString()].join("\n");
    t2.setDefaultAppearance(o2);
  };
  var dd = function(t2, e2) {
    var r2, i2, a2, s2 = ud(e2), h2 = ud(t2.acroField), l2 = e2.getRectangle(), u2 = e2.getAppearanceCharacteristics(), c2 = e2.getBorderStyle(), d2 = null !== (r2 = null == c2 ? void 0 : c2.getWidth()) && void 0 !== r2 ? r2 : 0, f2 = Gl(null == u2 ? void 0 : u2.getRotation()), p2 = Hl(l2, f2), g2 = p2.width, v2 = p2.height, y2 = Nc(n(n({}, l2), { rotation: f2 })), m2 = tc(0, 0, 0), b2 = null !== (i2 = sc(null == u2 ? void 0 : u2.getBorderColor())) && void 0 !== i2 ? i2 : m2, w2 = sc(null == u2 ? void 0 : u2.getBackgroundColor()), x2 = sc(null == u2 ? void 0 : u2.getBackgroundColor(), 0.8), k = null !== (a2 = null != s2 ? s2 : h2) && void 0 !== a2 ? a2 : m2;
    cd(s2 ? e2 : t2.acroField, k);
    var S2 = { x: 0 + d2 / 2, y: 0 + d2 / 2, width: g2 - d2, height: v2 - d2, thickness: 1.5, borderWidth: d2, borderColor: b2, markColor: k };
    return { normal: { on: o(y2, Pc(n(n({}, S2), { color: w2, filled: true }))), off: o(y2, Pc(n(n({}, S2), { color: w2, filled: false }))) }, down: { on: o(y2, Pc(n(n({}, S2), { color: x2, filled: true }))), off: o(y2, Pc(n(n({}, S2), { color: x2, filled: false }))) } };
  };
  var fd = function(t2, e2) {
    var r2, i2, a2, s2 = ud(e2), h2 = ud(t2.acroField), l2 = e2.getRectangle(), u2 = e2.getAppearanceCharacteristics(), c2 = e2.getBorderStyle(), d2 = null !== (r2 = null == c2 ? void 0 : c2.getWidth()) && void 0 !== r2 ? r2 : 0, f2 = Gl(null == u2 ? void 0 : u2.getRotation()), p2 = Hl(l2, f2), g2 = p2.width, v2 = p2.height, y2 = Nc(n(n({}, l2), { rotation: f2 })), m2 = tc(0, 0, 0), b2 = null !== (i2 = sc(null == u2 ? void 0 : u2.getBorderColor())) && void 0 !== i2 ? i2 : m2, w2 = sc(null == u2 ? void 0 : u2.getBackgroundColor()), x2 = sc(null == u2 ? void 0 : u2.getBackgroundColor(), 0.8), k = null !== (a2 = null != s2 ? s2 : h2) && void 0 !== a2 ? a2 : m2;
    cd(s2 ? e2 : t2.acroField, k);
    var S2 = { x: g2 / 2, y: v2 / 2, width: g2 - d2, height: v2 - d2, borderWidth: d2, borderColor: b2, dotColor: k };
    return { normal: { on: o(y2, Dc(n(n({}, S2), { color: w2, filled: true }))), off: o(y2, Dc(n(n({}, S2), { color: w2, filled: false }))) }, down: { on: o(y2, Dc(n(n({}, S2), { color: x2, filled: true }))), off: o(y2, Dc(n(n({}, S2), { color: x2, filled: false }))) } };
  };
  var pd = function(t2, e2, r2) {
    var i2, a2, s2, h2, l2, u2 = ud(e2), c2 = ud(t2.acroField), d2 = hd(e2), f2 = hd(t2.acroField), p2 = e2.getRectangle(), g2 = e2.getAppearanceCharacteristics(), v2 = e2.getBorderStyle(), y2 = null == g2 ? void 0 : g2.getCaptions(), m2 = null !== (i2 = null == y2 ? void 0 : y2.normal) && void 0 !== i2 ? i2 : "", b2 = null !== (s2 = null !== (a2 = null == y2 ? void 0 : y2.down) && void 0 !== a2 ? a2 : m2) && void 0 !== s2 ? s2 : "", w2 = null !== (h2 = null == v2 ? void 0 : v2.getWidth()) && void 0 !== h2 ? h2 : 0, x2 = Gl(null == g2 ? void 0 : g2.getRotation()), k = Hl(p2, x2), S2 = k.width, F2 = k.height, C2 = Nc(n(n({}, p2), { rotation: x2 })), A = tc(0, 0, 0), z2 = sc(null == g2 ? void 0 : g2.getBorderColor()), T2 = sc(null == g2 ? void 0 : g2.getBackgroundColor()), O2 = sc(null == g2 ? void 0 : g2.getBackgroundColor(), 0.8), R2 = { x: w2, y: w2, width: S2 - 2 * w2, height: F2 - 2 * w2 }, B2 = od(m2, { alignment: Qu.Center, fontSize: null != d2 ? d2 : f2, font: r2, bounds: R2 }), N2 = od(b2, { alignment: Qu.Center, fontSize: null != d2 ? d2 : f2, font: r2, bounds: R2 }), P2 = Math.min(B2.fontSize, N2.fontSize), D2 = null !== (l2 = null != u2 ? u2 : c2) && void 0 !== l2 ? l2 : A;
    cd(u2 || void 0 !== d2 ? e2 : t2.acroField, D2, r2, P2);
    var j2 = { x: 0 + w2 / 2, y: 0 + w2 / 2, width: S2 - w2, height: F2 - w2, borderWidth: w2, borderColor: z2, textColor: D2, font: r2.name, fontSize: P2 };
    return { normal: o(C2, jc(n(n({}, j2), { color: T2, textLines: [B2.line] }))), down: o(C2, jc(n(n({}, j2), { color: O2, textLines: [N2.line] }))) };
  };
  var gd = function(t2, e2, r2) {
    var i2, a2, s2, h2, l2, u2, c2 = ud(e2), d2 = ud(t2.acroField), f2 = hd(e2), p2 = hd(t2.acroField), g2 = e2.getRectangle(), v2 = e2.getAppearanceCharacteristics(), y2 = e2.getBorderStyle(), m2 = null !== (i2 = t2.getText()) && void 0 !== i2 ? i2 : "", b2 = null !== (a2 = null == y2 ? void 0 : y2.getWidth()) && void 0 !== a2 ? a2 : 0, w2 = Gl(null == v2 ? void 0 : v2.getRotation()), x2 = Hl(g2, w2), k = x2.width, S2 = x2.height, F2 = Nc(n(n({}, g2), { rotation: w2 })), C2 = tc(0, 0, 0), A = sc(null == v2 ? void 0 : v2.getBorderColor()), z2 = sc(null == v2 ? void 0 : v2.getBackgroundColor()), T2 = t2.isCombed() ? 0 : 1, O2 = { x: b2 + T2, y: b2 + T2, width: k - 2 * (b2 + T2), height: S2 - 2 * (b2 + T2) };
    if (t2.isMultiline()) l2 = (R2 = rd(m2, { alignment: t2.getAlignment(), fontSize: null != f2 ? f2 : p2, font: r2, bounds: O2 })).lines, u2 = R2.fontSize;
    else if (t2.isCombed()) {
      l2 = (R2 = id(m2, { fontSize: null != f2 ? f2 : p2, font: r2, bounds: O2, cellCount: null !== (s2 = t2.getMaxLength()) && void 0 !== s2 ? s2 : 0 })).cells, u2 = R2.fontSize;
    } else {
      var R2;
      l2 = [(R2 = od(m2, { alignment: t2.getAlignment(), fontSize: null != f2 ? f2 : p2, font: r2, bounds: O2 })).line], u2 = R2.fontSize;
    }
    var B2 = null !== (h2 = null != c2 ? c2 : d2) && void 0 !== h2 ? h2 : C2;
    cd(c2 || void 0 !== f2 ? e2 : t2.acroField, B2, r2, u2);
    var N2 = { x: 0 + b2 / 2, y: 0 + b2 / 2, width: k - b2, height: S2 - b2, borderWidth: null != b2 ? b2 : 0, borderColor: A, textColor: B2, font: r2.name, fontSize: u2, color: z2, textLines: l2, padding: T2 };
    return o(F2, Ic(N2));
  };
  var vd = function(t2, e2, r2) {
    var i2, a2, s2, h2 = ud(e2), l2 = ud(t2.acroField), u2 = hd(e2), c2 = hd(t2.acroField), d2 = e2.getRectangle(), f2 = e2.getAppearanceCharacteristics(), p2 = e2.getBorderStyle(), g2 = null !== (i2 = t2.getSelected()[0]) && void 0 !== i2 ? i2 : "", v2 = null !== (a2 = null == p2 ? void 0 : p2.getWidth()) && void 0 !== a2 ? a2 : 0, y2 = Gl(null == f2 ? void 0 : f2.getRotation()), m2 = Hl(d2, y2), b2 = m2.width, w2 = m2.height, x2 = Nc(n(n({}, d2), { rotation: y2 })), k = tc(0, 0, 0), S2 = sc(null == f2 ? void 0 : f2.getBorderColor()), F2 = sc(null == f2 ? void 0 : f2.getBackgroundColor()), C2 = { x: v2 + 1, y: v2 + 1, width: b2 - 2 * (v2 + 1), height: w2 - 2 * (v2 + 1) }, A = od(g2, { alignment: Qu.Left, fontSize: null != u2 ? u2 : c2, font: r2, bounds: C2 }), z2 = A.line, T2 = A.fontSize, O2 = null !== (s2 = null != h2 ? h2 : l2) && void 0 !== s2 ? s2 : k;
    cd(h2 || void 0 !== u2 ? e2 : t2.acroField, O2, r2, T2);
    var R2 = { x: 0 + v2 / 2, y: 0 + v2 / 2, width: b2 - v2, height: w2 - v2, borderWidth: null != v2 ? v2 : 0, borderColor: S2, textColor: O2, font: r2.name, fontSize: T2, color: F2, textLines: [z2], padding: 1 };
    return o(x2, Ic(R2));
  };
  var yd = function(t2, e2, r2) {
    var i2, a2, s2 = ud(e2), h2 = ud(t2.acroField), l2 = hd(e2), u2 = hd(t2.acroField), c2 = e2.getRectangle(), d2 = e2.getAppearanceCharacteristics(), f2 = e2.getBorderStyle(), p2 = null !== (i2 = null == f2 ? void 0 : f2.getWidth()) && void 0 !== i2 ? i2 : 0, g2 = Gl(null == d2 ? void 0 : d2.getRotation()), v2 = Hl(c2, g2), y2 = v2.width, m2 = v2.height, b2 = Nc(n(n({}, c2), { rotation: g2 })), w2 = tc(0, 0, 0), x2 = sc(null == d2 ? void 0 : d2.getBorderColor()), k = sc(null == d2 ? void 0 : d2.getBackgroundColor()), S2 = t2.getOptions(), F2 = t2.getSelected();
    t2.isSorted() && S2.sort();
    for (var C2 = "", A = 0, z2 = S2.length; A < z2; A++) C2 += S2[A], A < z2 - 1 && (C2 += "\n");
    var T2 = { x: p2 + 1, y: p2 + 1, width: y2 - 2 * (p2 + 1), height: m2 - 2 * (p2 + 1) }, O2 = rd(C2, { alignment: Qu.Left, fontSize: null != l2 ? l2 : u2, font: r2, bounds: T2 }), R2 = O2.lines, B2 = O2.fontSize, N2 = O2.lineHeight, P2 = [];
    for (A = 0, z2 = R2.length; A < z2; A++) {
      var D2 = R2[A];
      F2.includes(D2.text) && P2.push(A);
    }
    var j2 = tc(0.6, 193 / 255, 218 / 255), E2 = null !== (a2 = null != s2 ? s2 : h2) && void 0 !== a2 ? a2 : w2;
    return cd(s2 || void 0 !== l2 ? e2 : t2.acroField, E2, r2, B2), o(b2, Mc({ x: 0 + p2 / 2, y: 0 + p2 / 2, width: y2 - p2, height: m2 - p2, borderWidth: null != p2 ? p2 : 0, borderColor: x2, textColor: E2, font: r2.name, fontSize: B2, color: k, textLines: R2, lineHeight: N2, selectedColor: j2, selectedLines: P2, padding: 1 }));
  };
  var md = (function() {
    function t2(t3, e2, n2) {
      this.alreadyEmbedded = false, Pn(t3, "ref", [[No, "PDFRef"]]), Pn(e2, "doc", [[Vd, "PDFDocument"]]), Pn(n2, "embedder", [[Oh, "PDFPageEmbedder"]]), this.ref = t3, this.doc = e2, this.width = n2.width, this.height = n2.height, this.embedder = n2;
    }
    return t2.prototype.scale = function(t3) {
      return Pn(t3, "factor", ["number"]), { width: this.width * t3, height: this.height * t3 };
    }, t2.prototype.size = function() {
      return this.scale(1);
    }, t2.prototype.embed = function() {
      return r(this, void 0, void 0, (function() {
        return i(this, (function(t3) {
          switch (t3.label) {
            case 0:
              return this.alreadyEmbedded ? [3, 2] : [4, this.embedder.embedIntoContext(this.doc.context, this.ref)];
            case 1:
              t3.sent(), this.alreadyEmbedded = true, t3.label = 2;
            case 2:
              return [2];
          }
        }));
      }));
    }, t2.of = function(e2, n2, r2) {
      return new t2(e2, n2, r2);
    }, t2;
  })();
  var bd = (function() {
    function t2(t3, e2, n2) {
      this.modified = true, Pn(t3, "ref", [[No, "PDFRef"]]), Pn(e2, "doc", [[Vd, "PDFDocument"]]), Pn(n2, "embedder", [[oa, "CustomFontEmbedder"], [$o, "StandardFontEmbedder"]]), this.ref = t3, this.doc = e2, this.name = n2.fontName, this.embedder = n2;
    }
    return t2.prototype.encodeText = function(t3) {
      return Pn(t3, "text", ["string"]), this.modified = true, this.embedder.encodeText(t3);
    }, t2.prototype.widthOfTextAtSize = function(t3, e2) {
      return Pn(t3, "text", ["string"]), Pn(e2, "size", ["number"]), this.embedder.widthOfTextAtSize(t3, e2);
    }, t2.prototype.heightAtSize = function(t3, e2) {
      var n2;
      return Pn(t3, "size", ["number"]), Dn(null == e2 ? void 0 : e2.descender, "options.descender", ["boolean"]), this.embedder.heightOfFontAtSize(t3, { descender: null === (n2 = null == e2 ? void 0 : e2.descender) || void 0 === n2 || n2 });
    }, t2.prototype.sizeAtHeight = function(t3) {
      return Pn(t3, "height", ["number"]), this.embedder.sizeOfFontAtHeight(t3);
    }, t2.prototype.getCharacterSet = function() {
      return this.embedder instanceof $o ? this.embedder.encoding.supportedCodePoints : this.embedder.font.characterSet;
    }, t2.prototype.embed = function() {
      return r(this, void 0, void 0, (function() {
        return i(this, (function(t3) {
          switch (t3.label) {
            case 0:
              return this.modified ? [4, this.embedder.embedIntoContext(this.doc.context, this.ref)] : [3, 2];
            case 1:
              t3.sent(), this.modified = false, t3.label = 2;
            case 2:
              return [2];
          }
        }));
      }));
    }, t2.of = function(e2, n2, r2) {
      return new t2(e2, n2, r2);
    }, t2;
  })();
  var wd = (function() {
    function t2(t3, e2, n2) {
      Pn(t3, "ref", [[No, "PDFRef"]]), Pn(e2, "doc", [[Vd, "PDFDocument"]]), Pn(n2, "embedder", [[ca, "JpegEmbedder"], [dh, "PngEmbedder"]]), this.ref = t3, this.doc = e2, this.width = n2.width, this.height = n2.height, this.embedder = n2;
    }
    return t2.prototype.scale = function(t3) {
      return Pn(t3, "factor", ["number"]), { width: this.width * t3, height: this.height * t3 };
    }, t2.prototype.scaleToFit = function(t3, e2) {
      Pn(t3, "width", ["number"]), Pn(e2, "height", ["number"]);
      var n2 = t3 / this.width, r2 = e2 / this.height, i2 = Math.min(n2, r2);
      return this.scale(i2);
    }, t2.prototype.size = function() {
      return this.scale(1);
    }, t2.prototype.embed = function() {
      return r(this, void 0, void 0, (function() {
        var t3, e2, n2;
        return i(this, (function(r2) {
          switch (r2.label) {
            case 0:
              return this.embedder ? (this.embedTask || (e2 = (t3 = this).doc, n2 = t3.ref, this.embedTask = this.embedder.embedIntoContext(e2.context, n2)), [4, this.embedTask]) : [2];
            case 1:
              return r2.sent(), this.embedder = void 0, [2];
          }
        }));
      }));
    }, t2.of = function(e2, n2, r2) {
      return new t2(e2, n2, r2);
    }, t2;
  })();
  !(function(t2) {
    t2[t2.Left = 0] = "Left", t2[t2.Center = 1] = "Center", t2[t2.Right = 2] = "Right";
  })($c || ($c = {}));
  var xd;
  var kd = function(t2) {
    Dn(null == t2 ? void 0 : t2.x, "options.x", ["number"]), Dn(null == t2 ? void 0 : t2.y, "options.y", ["number"]), Dn(null == t2 ? void 0 : t2.width, "options.width", ["number"]), Dn(null == t2 ? void 0 : t2.height, "options.height", ["number"]), Dn(null == t2 ? void 0 : t2.textColor, "options.textColor", [[Object, "Color"]]), Dn(null == t2 ? void 0 : t2.backgroundColor, "options.backgroundColor", [[Object, "Color"]]), Dn(null == t2 ? void 0 : t2.borderColor, "options.borderColor", [[Object, "Color"]]), Dn(null == t2 ? void 0 : t2.borderWidth, "options.borderWidth", ["number"]), Dn(null == t2 ? void 0 : t2.rotate, "options.rotate", [[Object, "Rotation"]]);
  };
  var Sd = (function() {
    function t2(t3, e2, n2) {
      Pn(t3, "acroField", [[qh, "PDFAcroTerminal"]]), Pn(e2, "ref", [[No, "PDFRef"]]), Pn(n2, "doc", [[Vd, "PDFDocument"]]), this.acroField = t3, this.ref = e2, this.doc = n2;
    }
    return t2.prototype.getName = function() {
      var t3;
      return null !== (t3 = this.acroField.getFullyQualifiedName()) && void 0 !== t3 ? t3 : "";
    }, t2.prototype.isReadOnly = function() {
      return this.acroField.hasFlag(Bh.ReadOnly);
    }, t2.prototype.enableReadOnly = function() {
      this.acroField.setFlagTo(Bh.ReadOnly, true);
    }, t2.prototype.disableReadOnly = function() {
      this.acroField.setFlagTo(Bh.ReadOnly, false);
    }, t2.prototype.isRequired = function() {
      return this.acroField.hasFlag(Bh.Required);
    }, t2.prototype.enableRequired = function() {
      this.acroField.setFlagTo(Bh.Required, true);
    }, t2.prototype.disableRequired = function() {
      this.acroField.setFlagTo(Bh.Required, false);
    }, t2.prototype.isExported = function() {
      return !this.acroField.hasFlag(Bh.NoExport);
    }, t2.prototype.enableExporting = function() {
      this.acroField.setFlagTo(Bh.NoExport, false);
    }, t2.prototype.disableExporting = function() {
      this.acroField.setFlagTo(Bh.NoExport, true);
    }, t2.prototype.needsAppearancesUpdate = function() {
      throw new Hn(this.constructor.name, "needsAppearancesUpdate");
    }, t2.prototype.defaultUpdateAppearances = function(t3) {
      throw new Hn(this.constructor.name, "defaultUpdateAppearances");
    }, t2.prototype.markAsDirty = function() {
      this.doc.getForm().markFieldAsDirty(this.ref);
    }, t2.prototype.markAsClean = function() {
      this.doc.getForm().markFieldAsClean(this.ref);
    }, t2.prototype.isDirty = function() {
      return this.doc.getForm().fieldIsDirty(this.ref);
    }, t2.prototype.createWidget = function(t3) {
      var e2, n2 = t3.textColor, r2 = t3.backgroundColor, i2 = t3.borderColor, o2 = t3.borderWidth, a2 = Ll(t3.rotate), s2 = t3.caption, h2 = t3.x, l2 = t3.y, u2 = t3.width + o2, c2 = t3.height + o2, d2 = Boolean(t3.hidden), f2 = t3.page;
      Mn(a2, "degreesAngle", 90);
      var p2 = Wh.create(this.doc.context, this.ref), g2 = _l({ x: h2, y: l2, width: u2, height: c2 }, o2, a2);
      p2.setRectangle(g2), f2 && p2.setP(f2);
      var v2 = p2.getOrCreateAppearanceCharacteristics();
      r2 && v2.setBackgroundColor(hc(r2)), v2.setRotation(a2), s2 && v2.setCaptions({ normal: s2 }), i2 && v2.setBorderColor(hc(i2));
      var y2 = p2.getOrCreateBorderStyle();
      if (void 0 !== o2 && y2.setWidth(o2), p2.setFlagTo(vl.Print, true), p2.setFlagTo(vl.Hidden, d2), p2.setFlagTo(vl.Invisible, false), n2) {
        var m2 = (null !== (e2 = this.acroField.getDefaultAppearance()) && void 0 !== e2 ? e2 : "") + "\n" + oc(n2).toString();
        this.acroField.setDefaultAppearance(m2);
      }
      return p2;
    }, t2.prototype.updateWidgetAppearanceWithFont = function(t3, e2, n2) {
      var r2 = n2.normal, i2 = n2.rollover, o2 = n2.down;
      this.updateWidgetAppearances(t3, { normal: this.createAppearanceStream(t3, r2, e2), rollover: i2 && this.createAppearanceStream(t3, i2, e2), down: o2 && this.createAppearanceStream(t3, o2, e2) });
    }, t2.prototype.updateOnOffWidgetAppearance = function(t3, e2, n2) {
      var r2 = n2.normal, i2 = n2.rollover, o2 = n2.down;
      this.updateWidgetAppearances(t3, { normal: this.createAppearanceDict(t3, r2, e2), rollover: i2 && this.createAppearanceDict(t3, i2, e2), down: o2 && this.createAppearanceDict(t3, o2, e2) });
    }, t2.prototype.updateWidgetAppearances = function(t3, e2) {
      var n2 = e2.normal, r2 = e2.rollover, i2 = e2.down;
      t3.setNormalAppearance(n2), r2 ? t3.setRolloverAppearance(r2) : t3.removeRolloverAppearance(), i2 ? t3.setDownAppearance(i2) : t3.removeDownAppearance();
    }, t2.prototype.createAppearanceStream = function(t3, e2, n2) {
      var r2, i2 = this.acroField.dict.context, o2 = t3.getRectangle(), a2 = o2.width, s2 = o2.height, h2 = n2 && { Font: (r2 = {}, r2[n2.name] = n2.ref, r2) }, l2 = i2.formXObject(e2, { Resources: h2, BBox: i2.obj([0, 0, a2, s2]), Matrix: i2.obj([1, 0, 0, 1, 0, 0]) });
      return i2.register(l2);
    }, t2.prototype.createImageAppearanceStream = function(t3, e2, r2) {
      var i2, a2, s2 = this.acroField.dict.context, h2 = t3.getRectangle(), l2 = t3.getAppearanceCharacteristics(), u2 = t3.getBorderStyle(), c2 = null !== (a2 = null == u2 ? void 0 : u2.getWidth()) && void 0 !== a2 ? a2 : 0, d2 = Gl(null == l2 ? void 0 : l2.getRotation()), f2 = Nc(n(n({}, h2), { rotation: d2 })), p2 = Hl(h2, d2), g2 = e2.scaleToFit(p2.width - 2 * c2, p2.height - 2 * c2), v2 = { x: c2, y: c2, width: g2.width, height: g2.height, rotate: Ml(0), xSkew: Ml(0), ySkew: Ml(0) };
      r2 === $c.Center ? (v2.x += (p2.width - 2 * c2) / 2 - g2.width / 2, v2.y += (p2.height - 2 * c2) / 2 - g2.height / 2) : r2 === $c.Right && (v2.x = p2.width - c2 - g2.width, v2.y = p2.height - c2 - g2.height);
      var y2 = this.doc.context.addRandomSuffix("Image", 10), m2 = o(f2, Sc(y2, v2)), b2 = { XObject: (i2 = {}, i2[y2] = e2.ref, i2) }, w2 = s2.formXObject(m2, { Resources: b2, BBox: s2.obj([0, 0, h2.width, h2.height]), Matrix: s2.obj([1, 0, 0, 1, 0, 0]) });
      return s2.register(w2);
    }, t2.prototype.createAppearanceDict = function(t3, e2, n2) {
      var r2 = this.acroField.dict.context, i2 = this.createAppearanceStream(t3, e2.on), o2 = this.createAppearanceStream(t3, e2.off), a2 = r2.obj({});
      return a2.set(n2, i2), a2.set(Co.of("Off"), o2), a2;
    }, t2;
  })();
  var Fd = (function(t2) {
    function n2(e2, n3, r2) {
      var i2 = t2.call(this, e2, n3, r2) || this;
      return Pn(e2, "acroCheckBox", [[Lh, "PDFAcroCheckBox"]]), i2.acroField = e2, i2;
    }
    return e(n2, t2), n2.prototype.check = function() {
      var t3, e2 = null !== (t3 = this.acroField.getOnValue()) && void 0 !== t3 ? t3 : Co.of("Yes");
      this.markAsDirty(), this.acroField.setValue(e2);
    }, n2.prototype.uncheck = function() {
      this.markAsDirty(), this.acroField.setValue(Co.of("Off"));
    }, n2.prototype.isChecked = function() {
      var t3 = this.acroField.getOnValue();
      return !!t3 && t3 === this.acroField.getValue();
    }, n2.prototype.addToPage = function(t3, e2) {
      var n3, r2, i2, o2, a2, s2;
      Pn(t3, "page", [[qd, "PDFPage"]]), kd(e2), e2 || (e2 = {}), "textColor" in e2 || (e2.textColor = tc(0, 0, 0)), "backgroundColor" in e2 || (e2.backgroundColor = tc(1, 1, 1)), "borderColor" in e2 || (e2.borderColor = tc(0, 0, 0)), "borderWidth" in e2 || (e2.borderWidth = 1);
      var h2 = this.createWidget({ x: null !== (n3 = e2.x) && void 0 !== n3 ? n3 : 0, y: null !== (r2 = e2.y) && void 0 !== r2 ? r2 : 0, width: null !== (i2 = e2.width) && void 0 !== i2 ? i2 : 50, height: null !== (o2 = e2.height) && void 0 !== o2 ? o2 : 50, textColor: e2.textColor, backgroundColor: e2.backgroundColor, borderColor: e2.borderColor, borderWidth: null !== (a2 = e2.borderWidth) && void 0 !== a2 ? a2 : 0, rotate: null !== (s2 = e2.rotate) && void 0 !== s2 ? s2 : Ml(0), hidden: e2.hidden, page: t3.ref }), l2 = this.doc.context.register(h2.dict);
      this.acroField.addWidget(l2), h2.setAppearanceState(Co.of("Off")), this.updateWidgetAppearance(h2, Co.of("Yes")), t3.node.addAnnot(l2);
    }, n2.prototype.needsAppearancesUpdate = function() {
      for (var t3, e2 = this.acroField.getWidgets(), n3 = 0, r2 = e2.length; n3 < r2; n3++) {
        var i2 = e2[n3], o2 = i2.getAppearanceState(), a2 = null === (t3 = i2.getAppearances()) || void 0 === t3 ? void 0 : t3.normal;
        if (!(a2 instanceof zo)) return true;
        if (o2 && !a2.has(o2)) return true;
      }
      return false;
    }, n2.prototype.defaultUpdateAppearances = function() {
      this.updateAppearances();
    }, n2.prototype.updateAppearances = function(t3) {
      var e2;
      Dn(t3, "provider", [Function]);
      for (var n3 = this.acroField.getWidgets(), r2 = 0, i2 = n3.length; r2 < i2; r2++) {
        var o2 = n3[r2], a2 = null !== (e2 = o2.getOnValue()) && void 0 !== e2 ? e2 : Co.of("Yes");
        a2 && this.updateWidgetAppearance(o2, a2, t3);
      }
      this.markAsClean();
    }, n2.prototype.updateWidgetAppearance = function(t3, e2, n3) {
      var r2 = ad((null != n3 ? n3 : dd)(this, t3));
      this.updateOnOffWidgetAppearance(t3, e2, r2);
    }, n2.of = function(t3, e2, r2) {
      return new n2(t3, e2, r2);
    }, n2;
  })(Sd);
  var Cd = (function(t2) {
    function n2(e2, n3, r2) {
      var i2 = t2.call(this, e2, n3, r2) || this;
      return Pn(e2, "acroComboBox", [[_h, "PDFAcroComboBox"]]), i2.acroField = e2, i2;
    }
    return e(n2, t2), n2.prototype.getOptions = function() {
      for (var t3 = this.acroField.getOptions(), e2 = new Array(t3.length), n3 = 0, r2 = e2.length; n3 < r2; n3++) {
        var i2 = t3[n3], o2 = i2.display, a2 = i2.value;
        e2[n3] = (null != o2 ? o2 : a2).decodeText();
      }
      return e2;
    }, n2.prototype.getSelected = function() {
      for (var t3 = this.acroField.getValues(), e2 = new Array(t3.length), n3 = 0, r2 = t3.length; n3 < r2; n3++) e2[n3] = t3[n3].decodeText();
      return e2;
    }, n2.prototype.setOptions = function(t3) {
      Pn(t3, "options", [Array]);
      for (var e2 = new Array(t3.length), n3 = 0, r2 = t3.length; n3 < r2; n3++) e2[n3] = { value: Qo.fromText(t3[n3]) };
      this.acroField.setOptions(e2);
    }, n2.prototype.addOptions = function(t3) {
      Pn(t3, "options", ["string", Array]);
      for (var e2 = Array.isArray(t3) ? t3 : [t3], n3 = this.acroField.getOptions(), r2 = new Array(e2.length), i2 = 0, o2 = e2.length; i2 < o2; i2++) r2[i2] = { value: Qo.fromText(e2[i2]) };
      this.acroField.setOptions(n3.concat(r2));
    }, n2.prototype.select = function(t3, e2) {
      void 0 === e2 && (e2 = false), Pn(t3, "options", ["string", Array]), Pn(e2, "merge", ["boolean"]);
      var n3 = Array.isArray(t3) ? t3 : [t3], r2 = this.getOptions();
      n3.find((function(t4) {
        return !r2.includes(t4);
      })) && this.enableEditing(), this.markAsDirty(), (n3.length > 1 || 1 === n3.length && e2) && this.enableMultiselect();
      for (var i2 = new Array(n3.length), o2 = 0, a2 = n3.length; o2 < a2; o2++) i2[o2] = Qo.fromText(n3[o2]);
      if (e2) {
        var s2 = this.acroField.getValues();
        this.acroField.setValues(s2.concat(i2));
      } else this.acroField.setValues(i2);
    }, n2.prototype.clear = function() {
      this.markAsDirty(), this.acroField.setValues([]);
    }, n2.prototype.setFontSize = function(t3) {
      Vn(t3, "fontSize"), this.acroField.setFontSize(t3), this.markAsDirty();
    }, n2.prototype.isEditable = function() {
      return this.acroField.hasFlag(Dh.Edit);
    }, n2.prototype.enableEditing = function() {
      this.acroField.setFlagTo(Dh.Edit, true);
    }, n2.prototype.disableEditing = function() {
      this.acroField.setFlagTo(Dh.Edit, false);
    }, n2.prototype.isSorted = function() {
      return this.acroField.hasFlag(Dh.Sort);
    }, n2.prototype.enableSorting = function() {
      this.acroField.setFlagTo(Dh.Sort, true);
    }, n2.prototype.disableSorting = function() {
      this.acroField.setFlagTo(Dh.Sort, false);
    }, n2.prototype.isMultiselect = function() {
      return this.acroField.hasFlag(Dh.MultiSelect);
    }, n2.prototype.enableMultiselect = function() {
      this.acroField.setFlagTo(Dh.MultiSelect, true);
    }, n2.prototype.disableMultiselect = function() {
      this.acroField.setFlagTo(Dh.MultiSelect, false);
    }, n2.prototype.isSpellChecked = function() {
      return !this.acroField.hasFlag(Dh.DoNotSpellCheck);
    }, n2.prototype.enableSpellChecking = function() {
      this.acroField.setFlagTo(Dh.DoNotSpellCheck, false);
    }, n2.prototype.disableSpellChecking = function() {
      this.acroField.setFlagTo(Dh.DoNotSpellCheck, true);
    }, n2.prototype.isSelectOnClick = function() {
      return this.acroField.hasFlag(Dh.CommitOnSelChange);
    }, n2.prototype.enableSelectOnClick = function() {
      this.acroField.setFlagTo(Dh.CommitOnSelChange, true);
    }, n2.prototype.disableSelectOnClick = function() {
      this.acroField.setFlagTo(Dh.CommitOnSelChange, false);
    }, n2.prototype.addToPage = function(t3, e2) {
      var n3, r2, i2, o2, a2, s2, h2;
      Pn(t3, "page", [[qd, "PDFPage"]]), kd(e2), e2 || (e2 = {}), "textColor" in e2 || (e2.textColor = tc(0, 0, 0)), "backgroundColor" in e2 || (e2.backgroundColor = tc(1, 1, 1)), "borderColor" in e2 || (e2.borderColor = tc(0, 0, 0)), "borderWidth" in e2 || (e2.borderWidth = 1);
      var l2 = this.createWidget({ x: null !== (n3 = e2.x) && void 0 !== n3 ? n3 : 0, y: null !== (r2 = e2.y) && void 0 !== r2 ? r2 : 0, width: null !== (i2 = e2.width) && void 0 !== i2 ? i2 : 200, height: null !== (o2 = e2.height) && void 0 !== o2 ? o2 : 50, textColor: e2.textColor, backgroundColor: e2.backgroundColor, borderColor: e2.borderColor, borderWidth: null !== (a2 = e2.borderWidth) && void 0 !== a2 ? a2 : 0, rotate: null !== (s2 = e2.rotate) && void 0 !== s2 ? s2 : Ml(0), hidden: e2.hidden, page: t3.ref }), u2 = this.doc.context.register(l2.dict);
      this.acroField.addWidget(u2);
      var c2 = null !== (h2 = e2.font) && void 0 !== h2 ? h2 : this.doc.getForm().getDefaultFont();
      this.updateWidgetAppearance(l2, c2), t3.node.addAnnot(u2);
    }, n2.prototype.needsAppearancesUpdate = function() {
      var t3;
      if (this.isDirty()) return true;
      for (var e2 = this.acroField.getWidgets(), n3 = 0, r2 = e2.length; n3 < r2; n3++) {
        if (!((null === (t3 = e2[n3].getAppearances()) || void 0 === t3 ? void 0 : t3.normal) instanceof To)) return true;
      }
      return false;
    }, n2.prototype.defaultUpdateAppearances = function(t3) {
      Pn(t3, "font", [[bd, "PDFFont"]]), this.updateAppearances(t3);
    }, n2.prototype.updateAppearances = function(t3, e2) {
      Pn(t3, "font", [[bd, "PDFFont"]]), Dn(e2, "provider", [Function]);
      for (var n3 = this.acroField.getWidgets(), r2 = 0, i2 = n3.length; r2 < i2; r2++) {
        var o2 = n3[r2];
        this.updateWidgetAppearance(o2, t3, e2);
      }
      this.markAsClean();
    }, n2.prototype.updateWidgetAppearance = function(t3, e2, n3) {
      var r2 = ad((null != n3 ? n3 : vd)(this, t3, e2));
      this.updateWidgetAppearanceWithFont(t3, e2, r2);
    }, n2.of = function(t3, e2, r2) {
      return new n2(t3, e2, r2);
    }, n2;
  })(Sd);
  var Ad = (function(t2) {
    function n2(e2, n3, r2) {
      var i2 = t2.call(this, e2, n3, r2) || this;
      return Pn(e2, "acroListBox", [[$h, "PDFAcroListBox"]]), i2.acroField = e2, i2;
    }
    return e(n2, t2), n2.prototype.getOptions = function() {
      for (var t3 = this.acroField.getOptions(), e2 = new Array(t3.length), n3 = 0, r2 = e2.length; n3 < r2; n3++) {
        var i2 = t3[n3], o2 = i2.display, a2 = i2.value;
        e2[n3] = (null != o2 ? o2 : a2).decodeText();
      }
      return e2;
    }, n2.prototype.getSelected = function() {
      for (var t3 = this.acroField.getValues(), e2 = new Array(t3.length), n3 = 0, r2 = t3.length; n3 < r2; n3++) e2[n3] = t3[n3].decodeText();
      return e2;
    }, n2.prototype.setOptions = function(t3) {
      Pn(t3, "options", [Array]), this.markAsDirty();
      for (var e2 = new Array(t3.length), n3 = 0, r2 = t3.length; n3 < r2; n3++) e2[n3] = { value: Qo.fromText(t3[n3]) };
      this.acroField.setOptions(e2);
    }, n2.prototype.addOptions = function(t3) {
      Pn(t3, "options", ["string", Array]), this.markAsDirty();
      for (var e2 = Array.isArray(t3) ? t3 : [t3], n3 = this.acroField.getOptions(), r2 = new Array(e2.length), i2 = 0, o2 = e2.length; i2 < o2; i2++) r2[i2] = { value: Qo.fromText(e2[i2]) };
      this.acroField.setOptions(n3.concat(r2));
    }, n2.prototype.select = function(t3, e2) {
      void 0 === e2 && (e2 = false), Pn(t3, "options", ["string", Array]), Pn(e2, "merge", ["boolean"]);
      var n3 = Array.isArray(t3) ? t3 : [t3], r2 = this.getOptions();
      On(n3, "option", r2), this.markAsDirty(), (n3.length > 1 || 1 === n3.length && e2) && this.enableMultiselect();
      for (var i2 = new Array(n3.length), o2 = 0, a2 = n3.length; o2 < a2; o2++) i2[o2] = Qo.fromText(n3[o2]);
      if (e2) {
        var s2 = this.acroField.getValues();
        this.acroField.setValues(s2.concat(i2));
      } else this.acroField.setValues(i2);
    }, n2.prototype.clear = function() {
      this.markAsDirty(), this.acroField.setValues([]);
    }, n2.prototype.setFontSize = function(t3) {
      Vn(t3, "fontSize"), this.acroField.setFontSize(t3), this.markAsDirty();
    }, n2.prototype.isSorted = function() {
      return this.acroField.hasFlag(Dh.Sort);
    }, n2.prototype.enableSorting = function() {
      this.acroField.setFlagTo(Dh.Sort, true);
    }, n2.prototype.disableSorting = function() {
      this.acroField.setFlagTo(Dh.Sort, false);
    }, n2.prototype.isMultiselect = function() {
      return this.acroField.hasFlag(Dh.MultiSelect);
    }, n2.prototype.enableMultiselect = function() {
      this.acroField.setFlagTo(Dh.MultiSelect, true);
    }, n2.prototype.disableMultiselect = function() {
      this.acroField.setFlagTo(Dh.MultiSelect, false);
    }, n2.prototype.isSelectOnClick = function() {
      return this.acroField.hasFlag(Dh.CommitOnSelChange);
    }, n2.prototype.enableSelectOnClick = function() {
      this.acroField.setFlagTo(Dh.CommitOnSelChange, true);
    }, n2.prototype.disableSelectOnClick = function() {
      this.acroField.setFlagTo(Dh.CommitOnSelChange, false);
    }, n2.prototype.addToPage = function(t3, e2) {
      var n3, r2, i2, o2, a2, s2, h2;
      Pn(t3, "page", [[qd, "PDFPage"]]), kd(e2), e2 || (e2 = {}), "textColor" in e2 || (e2.textColor = tc(0, 0, 0)), "backgroundColor" in e2 || (e2.backgroundColor = tc(1, 1, 1)), "borderColor" in e2 || (e2.borderColor = tc(0, 0, 0)), "borderWidth" in e2 || (e2.borderWidth = 1);
      var l2 = this.createWidget({ x: null !== (n3 = e2.x) && void 0 !== n3 ? n3 : 0, y: null !== (r2 = e2.y) && void 0 !== r2 ? r2 : 0, width: null !== (i2 = e2.width) && void 0 !== i2 ? i2 : 200, height: null !== (o2 = e2.height) && void 0 !== o2 ? o2 : 100, textColor: e2.textColor, backgroundColor: e2.backgroundColor, borderColor: e2.borderColor, borderWidth: null !== (a2 = e2.borderWidth) && void 0 !== a2 ? a2 : 0, rotate: null !== (s2 = e2.rotate) && void 0 !== s2 ? s2 : Ml(0), hidden: e2.hidden, page: t3.ref }), u2 = this.doc.context.register(l2.dict);
      this.acroField.addWidget(u2);
      var c2 = null !== (h2 = e2.font) && void 0 !== h2 ? h2 : this.doc.getForm().getDefaultFont();
      this.updateWidgetAppearance(l2, c2), t3.node.addAnnot(u2);
    }, n2.prototype.needsAppearancesUpdate = function() {
      var t3;
      if (this.isDirty()) return true;
      for (var e2 = this.acroField.getWidgets(), n3 = 0, r2 = e2.length; n3 < r2; n3++) {
        if (!((null === (t3 = e2[n3].getAppearances()) || void 0 === t3 ? void 0 : t3.normal) instanceof To)) return true;
      }
      return false;
    }, n2.prototype.defaultUpdateAppearances = function(t3) {
      Pn(t3, "font", [[bd, "PDFFont"]]), this.updateAppearances(t3);
    }, n2.prototype.updateAppearances = function(t3, e2) {
      Pn(t3, "font", [[bd, "PDFFont"]]), Dn(e2, "provider", [Function]);
      for (var n3 = this.acroField.getWidgets(), r2 = 0, i2 = n3.length; r2 < i2; r2++) {
        var o2 = n3[r2];
        this.updateWidgetAppearance(o2, t3, e2);
      }
      this.markAsClean();
    }, n2.prototype.updateWidgetAppearance = function(t3, e2, n3) {
      var r2 = ad((null != n3 ? n3 : yd)(this, t3, e2));
      this.updateWidgetAppearanceWithFont(t3, e2, r2);
    }, n2.of = function(t3, e2, r2) {
      return new n2(t3, e2, r2);
    }, n2;
  })(Sd);
  var zd = (function(t2) {
    function n2(e2, n3, r2) {
      var i2 = t2.call(this, e2, n3, r2) || this;
      return Pn(e2, "acroRadioButton", [[Qh, "PDFAcroRadioButton"]]), i2.acroField = e2, i2;
    }
    return e(n2, t2), n2.prototype.getOptions = function() {
      var t3 = this.acroField.getExportValues();
      if (t3) {
        for (var e2 = new Array(t3.length), n3 = 0, r2 = t3.length; n3 < r2; n3++) e2[n3] = t3[n3].decodeText();
        return e2;
      }
      var i2 = this.acroField.getOnValues(), o2 = new Array(i2.length);
      for (n3 = 0, r2 = o2.length; n3 < r2; n3++) o2[n3] = i2[n3].decodeText();
      return o2;
    }, n2.prototype.getSelected = function() {
      var t3 = this.acroField.getValue();
      if (t3 !== Co.of("Off")) {
        var e2 = this.acroField.getExportValues();
        if (e2) {
          for (var n3 = this.acroField.getOnValues(), r2 = 0, i2 = n3.length; r2 < i2; r2++) if (n3[r2] === t3) return e2[r2].decodeText();
        }
        return t3.decodeText();
      }
    }, n2.prototype.select = function(t3) {
      Pn(t3, "option", ["string"]);
      var e2 = this.getOptions();
      zn(t3, "option", e2), this.markAsDirty();
      var n3 = this.acroField.getOnValues(), r2 = this.acroField.getExportValues();
      if (r2) for (var i2 = 0, o2 = r2.length; i2 < o2; i2++) r2[i2].decodeText() === t3 && this.acroField.setValue(n3[i2]);
      else for (i2 = 0, o2 = n3.length; i2 < o2; i2++) {
        var a2 = n3[i2];
        a2.decodeText() === t3 && this.acroField.setValue(a2);
      }
    }, n2.prototype.clear = function() {
      this.markAsDirty(), this.acroField.setValue(Co.of("Off"));
    }, n2.prototype.isOffToggleable = function() {
      return !this.acroField.hasFlag(Nh.NoToggleToOff);
    }, n2.prototype.enableOffToggling = function() {
      this.acroField.setFlagTo(Nh.NoToggleToOff, false);
    }, n2.prototype.disableOffToggling = function() {
      this.acroField.setFlagTo(Nh.NoToggleToOff, true);
    }, n2.prototype.isMutuallyExclusive = function() {
      return !this.acroField.hasFlag(Nh.RadiosInUnison);
    }, n2.prototype.enableMutualExclusion = function() {
      this.acroField.setFlagTo(Nh.RadiosInUnison, false);
    }, n2.prototype.disableMutualExclusion = function() {
      this.acroField.setFlagTo(Nh.RadiosInUnison, true);
    }, n2.prototype.addOptionToPage = function(t3, e2, n3) {
      var r2, i2, o2, a2, s2, h2, l2, u2, c2;
      Pn(t3, "option", ["string"]), Pn(e2, "page", [[qd, "PDFPage"]]), kd(n3);
      var d2 = this.createWidget({ x: null !== (r2 = null == n3 ? void 0 : n3.x) && void 0 !== r2 ? r2 : 0, y: null !== (i2 = null == n3 ? void 0 : n3.y) && void 0 !== i2 ? i2 : 0, width: null !== (o2 = null == n3 ? void 0 : n3.width) && void 0 !== o2 ? o2 : 50, height: null !== (a2 = null == n3 ? void 0 : n3.height) && void 0 !== a2 ? a2 : 50, textColor: null !== (s2 = null == n3 ? void 0 : n3.textColor) && void 0 !== s2 ? s2 : tc(0, 0, 0), backgroundColor: null !== (h2 = null == n3 ? void 0 : n3.backgroundColor) && void 0 !== h2 ? h2 : tc(1, 1, 1), borderColor: null !== (l2 = null == n3 ? void 0 : n3.borderColor) && void 0 !== l2 ? l2 : tc(0, 0, 0), borderWidth: null !== (u2 = null == n3 ? void 0 : n3.borderWidth) && void 0 !== u2 ? u2 : 1, rotate: null !== (c2 = null == n3 ? void 0 : n3.rotate) && void 0 !== c2 ? c2 : Ml(0), hidden: null == n3 ? void 0 : n3.hidden, page: e2.ref }), f2 = this.doc.context.register(d2.dict), p2 = this.acroField.addWidgetWithOpt(f2, Qo.fromText(t3), !this.isMutuallyExclusive());
      d2.setAppearanceState(Co.of("Off")), this.updateWidgetAppearance(d2, p2), e2.node.addAnnot(f2);
    }, n2.prototype.needsAppearancesUpdate = function() {
      for (var t3, e2 = this.acroField.getWidgets(), n3 = 0, r2 = e2.length; n3 < r2; n3++) {
        var i2 = e2[n3], o2 = i2.getAppearanceState(), a2 = null === (t3 = i2.getAppearances()) || void 0 === t3 ? void 0 : t3.normal;
        if (!(a2 instanceof zo)) return true;
        if (o2 && !a2.has(o2)) return true;
      }
      return false;
    }, n2.prototype.defaultUpdateAppearances = function() {
      this.updateAppearances();
    }, n2.prototype.updateAppearances = function(t3) {
      Dn(t3, "provider", [Function]);
      for (var e2 = this.acroField.getWidgets(), n3 = 0, r2 = e2.length; n3 < r2; n3++) {
        var i2 = e2[n3], o2 = i2.getOnValue();
        o2 && this.updateWidgetAppearance(i2, o2, t3);
      }
    }, n2.prototype.updateWidgetAppearance = function(t3, e2, n3) {
      var r2 = ad((null != n3 ? n3 : fd)(this, t3));
      this.updateOnOffWidgetAppearance(t3, e2, r2);
    }, n2.of = function(t3, e2, r2) {
      return new n2(t3, e2, r2);
    }, n2;
  })(Sd);
  var Td = (function(t2) {
    function n2(e2, n3, r2) {
      var i2 = t2.call(this, e2, n3, r2) || this;
      return Pn(e2, "acroSignature", [[Zh, "PDFAcroSignature"]]), i2.acroField = e2, i2;
    }
    return e(n2, t2), n2.prototype.needsAppearancesUpdate = function() {
      return false;
    }, n2.of = function(t3, e2, r2) {
      return new n2(t3, e2, r2);
    }, n2;
  })(Sd);
  var Od = (function(t2) {
    function n2(e2, n3, r2) {
      var i2 = t2.call(this, e2, n3, r2) || this;
      return Pn(e2, "acroText", [[Yh, "PDFAcroText"]]), i2.acroField = e2, i2;
    }
    return e(n2, t2), n2.prototype.getText = function() {
      var t3 = this.acroField.getValue();
      if (!t3 && this.isRichFormatted()) throw new Zc(this.getName());
      return null == t3 ? void 0 : t3.decodeText();
    }, n2.prototype.setText = function(t3) {
      Dn(t3, "text", ["string"]);
      var e2 = this.getMaxLength();
      if (void 0 !== e2 && t3 && t3.length > e2) throw new Jc(t3.length, e2, this.getName());
      this.markAsDirty(), this.disableRichFormatting(), t3 ? this.acroField.setValue(Qo.fromText(t3)) : this.acroField.removeValue();
    }, n2.prototype.getAlignment = function() {
      var t3 = this.acroField.getQuadding();
      return 0 === t3 ? Qu.Left : 1 === t3 ? Qu.Center : 2 === t3 ? Qu.Right : Qu.Left;
    }, n2.prototype.setAlignment = function(t3) {
      zn(t3, "alignment", Qu), this.markAsDirty(), this.acroField.setQuadding(t3);
    }, n2.prototype.getMaxLength = function() {
      return this.acroField.getMaxLength();
    }, n2.prototype.setMaxLength = function(t3) {
      if (In(t3, "maxLength", 0, Number.MAX_SAFE_INTEGER), this.markAsDirty(), void 0 === t3) this.acroField.removeMaxLength();
      else {
        var e2 = this.getText();
        if (e2 && e2.length > t3) throw new Qc(e2.length, t3, this.getName());
        this.acroField.setMaxLength(t3);
      }
    }, n2.prototype.removeMaxLength = function() {
      this.markAsDirty(), this.acroField.removeMaxLength();
    }, n2.prototype.setImage = function(t3) {
      for (var e2 = this.getAlignment(), n3 = e2 === Qu.Center ? $c.Center : e2 === Qu.Right ? $c.Right : $c.Left, r2 = this.acroField.getWidgets(), i2 = 0, o2 = r2.length; i2 < o2; i2++) {
        var a2 = r2[i2], s2 = this.createImageAppearanceStream(a2, t3, n3);
        this.updateWidgetAppearances(a2, { normal: s2 });
      }
      this.markAsClean();
    }, n2.prototype.setFontSize = function(t3) {
      Vn(t3, "fontSize"), this.acroField.setFontSize(t3), this.markAsDirty();
    }, n2.prototype.isMultiline = function() {
      return this.acroField.hasFlag(Ph.Multiline);
    }, n2.prototype.enableMultiline = function() {
      this.markAsDirty(), this.acroField.setFlagTo(Ph.Multiline, true);
    }, n2.prototype.disableMultiline = function() {
      this.markAsDirty(), this.acroField.setFlagTo(Ph.Multiline, false);
    }, n2.prototype.isPassword = function() {
      return this.acroField.hasFlag(Ph.Password);
    }, n2.prototype.enablePassword = function() {
      this.acroField.setFlagTo(Ph.Password, true);
    }, n2.prototype.disablePassword = function() {
      this.acroField.setFlagTo(Ph.Password, false);
    }, n2.prototype.isFileSelector = function() {
      return this.acroField.hasFlag(Ph.FileSelect);
    }, n2.prototype.enableFileSelection = function() {
      this.acroField.setFlagTo(Ph.FileSelect, true);
    }, n2.prototype.disableFileSelection = function() {
      this.acroField.setFlagTo(Ph.FileSelect, false);
    }, n2.prototype.isSpellChecked = function() {
      return !this.acroField.hasFlag(Ph.DoNotSpellCheck);
    }, n2.prototype.enableSpellChecking = function() {
      this.acroField.setFlagTo(Ph.DoNotSpellCheck, false);
    }, n2.prototype.disableSpellChecking = function() {
      this.acroField.setFlagTo(Ph.DoNotSpellCheck, true);
    }, n2.prototype.isScrollable = function() {
      return !this.acroField.hasFlag(Ph.DoNotScroll);
    }, n2.prototype.enableScrolling = function() {
      this.acroField.setFlagTo(Ph.DoNotScroll, false);
    }, n2.prototype.disableScrolling = function() {
      this.acroField.setFlagTo(Ph.DoNotScroll, true);
    }, n2.prototype.isCombed = function() {
      return this.acroField.hasFlag(Ph.Comb) && !this.isMultiline() && !this.isPassword() && !this.isFileSelector() && void 0 !== this.getMaxLength();
    }, n2.prototype.enableCombing = function() {
      if (void 0 === this.getMaxLength()) {
        console.warn("PDFTextFields must have a max length in order to be combed");
      }
      this.markAsDirty(), this.disableMultiline(), this.disablePassword(), this.disableFileSelection(), this.acroField.setFlagTo(Ph.Comb, true);
    }, n2.prototype.disableCombing = function() {
      this.markAsDirty(), this.acroField.setFlagTo(Ph.Comb, false);
    }, n2.prototype.isRichFormatted = function() {
      return this.acroField.hasFlag(Ph.RichText);
    }, n2.prototype.enableRichFormatting = function() {
      this.acroField.setFlagTo(Ph.RichText, true);
    }, n2.prototype.disableRichFormatting = function() {
      this.acroField.setFlagTo(Ph.RichText, false);
    }, n2.prototype.addToPage = function(t3, e2) {
      var n3, r2, i2, o2, a2, s2, h2;
      Pn(t3, "page", [[qd, "PDFPage"]]), kd(e2), e2 || (e2 = {}), "textColor" in e2 || (e2.textColor = tc(0, 0, 0)), "backgroundColor" in e2 || (e2.backgroundColor = tc(1, 1, 1)), "borderColor" in e2 || (e2.borderColor = tc(0, 0, 0)), "borderWidth" in e2 || (e2.borderWidth = 1);
      var l2 = this.createWidget({ x: null !== (n3 = e2.x) && void 0 !== n3 ? n3 : 0, y: null !== (r2 = e2.y) && void 0 !== r2 ? r2 : 0, width: null !== (i2 = e2.width) && void 0 !== i2 ? i2 : 200, height: null !== (o2 = e2.height) && void 0 !== o2 ? o2 : 50, textColor: e2.textColor, backgroundColor: e2.backgroundColor, borderColor: e2.borderColor, borderWidth: null !== (a2 = e2.borderWidth) && void 0 !== a2 ? a2 : 0, rotate: null !== (s2 = e2.rotate) && void 0 !== s2 ? s2 : Ml(0), hidden: e2.hidden, page: t3.ref }), u2 = this.doc.context.register(l2.dict);
      this.acroField.addWidget(u2);
      var c2 = null !== (h2 = e2.font) && void 0 !== h2 ? h2 : this.doc.getForm().getDefaultFont();
      this.updateWidgetAppearance(l2, c2), t3.node.addAnnot(u2);
    }, n2.prototype.needsAppearancesUpdate = function() {
      var t3;
      if (this.isDirty()) return true;
      for (var e2 = this.acroField.getWidgets(), n3 = 0, r2 = e2.length; n3 < r2; n3++) {
        if (!((null === (t3 = e2[n3].getAppearances()) || void 0 === t3 ? void 0 : t3.normal) instanceof To)) return true;
      }
      return false;
    }, n2.prototype.defaultUpdateAppearances = function(t3) {
      Pn(t3, "font", [[bd, "PDFFont"]]), this.updateAppearances(t3);
    }, n2.prototype.updateAppearances = function(t3, e2) {
      Pn(t3, "font", [[bd, "PDFFont"]]), Dn(e2, "provider", [Function]);
      for (var n3 = this.acroField.getWidgets(), r2 = 0, i2 = n3.length; r2 < i2; r2++) {
        var o2 = n3[r2];
        this.updateWidgetAppearance(o2, t3, e2);
      }
      this.markAsClean();
    }, n2.prototype.updateWidgetAppearance = function(t3, e2, n3) {
      var r2 = ad((null != n3 ? n3 : gd)(this, t3, e2));
      this.updateWidgetAppearanceWithFont(t3, e2, r2);
    }, n2.of = function(t3, e2, r2) {
      return new n2(t3, e2, r2);
    }, n2;
  })(Sd);
  !(function(t2) {
    t2.Courier = "Courier", t2.CourierBold = "Courier-Bold", t2.CourierOblique = "Courier-Oblique", t2.CourierBoldOblique = "Courier-BoldOblique", t2.Helvetica = "Helvetica", t2.HelveticaBold = "Helvetica-Bold", t2.HelveticaOblique = "Helvetica-Oblique", t2.HelveticaBoldOblique = "Helvetica-BoldOblique", t2.TimesRoman = "Times-Roman", t2.TimesRomanBold = "Times-Bold", t2.TimesRomanItalic = "Times-Italic", t2.TimesRomanBoldItalic = "Times-BoldItalic", t2.Symbol = "Symbol", t2.ZapfDingbats = "ZapfDingbats";
  })(xd || (xd = {}));
  var Rd;
  var Bd = (function() {
    function t2(t3, e2) {
      var n2 = this;
      this.embedDefaultFont = function() {
        return n2.doc.embedStandardFont(xd.Helvetica);
      }, Pn(t3, "acroForm", [[ll, "PDFAcroForm"]]), Pn(e2, "doc", [[Vd, "PDFDocument"]]), this.acroForm = t3, this.doc = e2, this.dirtyFields = /* @__PURE__ */ new Set(), this.defaultFontCache = Gn.populatedBy(this.embedDefaultFont);
    }
    return t2.prototype.hasXFA = function() {
      return this.acroForm.dict.has(Co.of("XFA"));
    }, t2.prototype.deleteXFA = function() {
      this.acroForm.dict.delete(Co.of("XFA"));
    }, t2.prototype.getFields = function() {
      for (var t3 = this.acroForm.getAllFields(), e2 = [], n2 = 0, r2 = t3.length; n2 < r2; n2++) {
        var i2 = t3[n2], o2 = i2[0], a2 = i2[1], s2 = Nd(o2, a2, this.doc);
        s2 && e2.push(s2);
      }
      return e2;
    }, t2.prototype.getFieldMaybe = function(t3) {
      Pn(t3, "name", ["string"]);
      for (var e2 = this.getFields(), n2 = 0, r2 = e2.length; n2 < r2; n2++) {
        var i2 = e2[n2];
        if (i2.getName() === t3) return i2;
      }
    }, t2.prototype.getField = function(t3) {
      Pn(t3, "name", ["string"]);
      var e2 = this.getFieldMaybe(t3);
      if (e2) return e2;
      throw new Kc(t3);
    }, t2.prototype.getButton = function(t3) {
      Pn(t3, "name", ["string"]);
      var e2 = this.getField(t3);
      if (e2 instanceof Kd) return e2;
      throw new Lc(t3, Kd, e2);
    }, t2.prototype.getCheckBox = function(t3) {
      Pn(t3, "name", ["string"]);
      var e2 = this.getField(t3);
      if (e2 instanceof Fd) return e2;
      throw new Lc(t3, Fd, e2);
    }, t2.prototype.getDropdown = function(t3) {
      Pn(t3, "name", ["string"]);
      var e2 = this.getField(t3);
      if (e2 instanceof Cd) return e2;
      throw new Lc(t3, Cd, e2);
    }, t2.prototype.getOptionList = function(t3) {
      Pn(t3, "name", ["string"]);
      var e2 = this.getField(t3);
      if (e2 instanceof Ad) return e2;
      throw new Lc(t3, Ad, e2);
    }, t2.prototype.getRadioGroup = function(t3) {
      Pn(t3, "name", ["string"]);
      var e2 = this.getField(t3);
      if (e2 instanceof zd) return e2;
      throw new Lc(t3, zd, e2);
    }, t2.prototype.getSignature = function(t3) {
      Pn(t3, "name", ["string"]);
      var e2 = this.getField(t3);
      if (e2 instanceof Td) return e2;
      throw new Lc(t3, Td, e2);
    }, t2.prototype.getTextField = function(t3) {
      Pn(t3, "name", ["string"]);
      var e2 = this.getField(t3);
      if (e2 instanceof Od) return e2;
      throw new Lc(t3, Od, e2);
    }, t2.prototype.createButton = function(t3) {
      Pn(t3, "name", ["string"]);
      var e2 = Pd(t3), n2 = this.findOrCreateNonTerminals(e2.nonTerminal), r2 = Jh.create(this.doc.context);
      return r2.setPartialName(e2.terminal), Dd(n2, [r2, r2.ref], e2.terminal), Kd.of(r2, r2.ref, this.doc);
    }, t2.prototype.createCheckBox = function(t3) {
      Pn(t3, "name", ["string"]);
      var e2 = Pd(t3), n2 = this.findOrCreateNonTerminals(e2.nonTerminal), r2 = Lh.create(this.doc.context);
      return r2.setPartialName(e2.terminal), Dd(n2, [r2, r2.ref], e2.terminal), Fd.of(r2, r2.ref, this.doc);
    }, t2.prototype.createDropdown = function(t3) {
      Pn(t3, "name", ["string"]);
      var e2 = Pd(t3), n2 = this.findOrCreateNonTerminals(e2.nonTerminal), r2 = _h.create(this.doc.context);
      return r2.setPartialName(e2.terminal), Dd(n2, [r2, r2.ref], e2.terminal), Cd.of(r2, r2.ref, this.doc);
    }, t2.prototype.createOptionList = function(t3) {
      Pn(t3, "name", ["string"]);
      var e2 = Pd(t3), n2 = this.findOrCreateNonTerminals(e2.nonTerminal), r2 = $h.create(this.doc.context);
      return r2.setPartialName(e2.terminal), Dd(n2, [r2, r2.ref], e2.terminal), Ad.of(r2, r2.ref, this.doc);
    }, t2.prototype.createRadioGroup = function(t3) {
      Pn(t3, "name", ["string"]);
      var e2 = Pd(t3), n2 = this.findOrCreateNonTerminals(e2.nonTerminal), r2 = Qh.create(this.doc.context);
      return r2.setPartialName(e2.terminal), Dd(n2, [r2, r2.ref], e2.terminal), zd.of(r2, r2.ref, this.doc);
    }, t2.prototype.createTextField = function(t3) {
      Pn(t3, "name", ["string"]);
      var e2 = Pd(t3), n2 = this.findOrCreateNonTerminals(e2.nonTerminal), r2 = Yh.create(this.doc.context);
      return r2.setPartialName(e2.terminal), Dd(n2, [r2, r2.ref], e2.terminal), Od.of(r2, r2.ref, this.doc);
    }, t2.prototype.flatten = function(t3) {
      void 0 === t3 && (t3 = { updateFieldAppearances: true }), t3.updateFieldAppearances && this.updateFieldAppearances();
      for (var e2 = this.getFields(), r2 = 0, i2 = e2.length; r2 < i2; r2++) {
        for (var a2 = e2[r2], s2 = a2.acroField.getWidgets(), h2 = 0, l2 = s2.length; h2 < l2; h2++) {
          var u2 = s2[h2], c2 = this.findWidgetPage(u2), d2 = this.findWidgetAppearanceRef(a2, u2), f2 = c2.node.newXObject("FlatWidget", d2), p2 = u2.getRectangle(), g2 = o([fu(), tu(p2.x, p2.y)], Nc(n(n({}, p2), { rotation: 0 })), [Ku(f2), pu()]).filter(Boolean);
          c2.pushOperators.apply(c2, g2);
        }
        this.removeField(a2);
      }
    }, t2.prototype.removeField = function(t3) {
      for (var e2 = t3.acroField.getWidgets(), n2 = /* @__PURE__ */ new Set(), r2 = 0, i2 = e2.length; r2 < i2; r2++) {
        var o2 = e2[r2], a2 = this.findWidgetAppearanceRef(t3, o2), s2 = this.findWidgetPage(o2);
        n2.add(s2), s2.node.removeAnnot(a2);
      }
      n2.forEach((function(e3) {
        return e3.node.removeAnnot(t3.ref);
      })), this.acroForm.removeField(t3.acroField);
      for (var h2 = t3.acroField.normalizedEntries().Kids, l2 = h2.size(), u2 = 0; u2 < l2; u2++) {
        var c2 = h2.get(u2);
        c2 instanceof No && this.doc.context.delete(c2);
      }
      this.doc.context.delete(t3.ref);
    }, t2.prototype.updateFieldAppearances = function(t3) {
      Dn(t3, "font", [[bd, "PDFFont"]]), t3 = null != t3 ? t3 : this.getDefaultFont();
      for (var e2 = this.getFields(), n2 = 0, r2 = e2.length; n2 < r2; n2++) {
        var i2 = e2[n2];
        i2.needsAppearancesUpdate() && i2.defaultUpdateAppearances(t3);
      }
    }, t2.prototype.markFieldAsDirty = function(t3) {
      Dn(t3, "fieldRef", [[No, "PDFRef"]]), this.dirtyFields.add(t3);
    }, t2.prototype.markFieldAsClean = function(t3) {
      Dn(t3, "fieldRef", [[No, "PDFRef"]]), this.dirtyFields.delete(t3);
    }, t2.prototype.fieldIsDirty = function(t3) {
      return Dn(t3, "fieldRef", [[No, "PDFRef"]]), this.dirtyFields.has(t3);
    }, t2.prototype.getDefaultFont = function() {
      return this.defaultFontCache.access();
    }, t2.prototype.findWidgetPage = function(t3) {
      var e2 = t3.P(), n2 = this.doc.getPages().find((function(t4) {
        return t4.ref === e2;
      }));
      if (void 0 === n2) {
        var r2 = this.doc.context.getObjectRef(t3.dict);
        if (void 0 === r2) throw new Error("Could not find PDFRef for PDFObject");
        if (void 0 === (n2 = this.doc.findPageForAnnotationRef(r2))) throw new Error("Could not find page for PDFRef " + r2);
      }
      return n2;
    }, t2.prototype.findWidgetAppearanceRef = function(t3, e2) {
      var n2, r2 = e2.getNormalAppearance();
      if (r2 instanceof zo && (t3 instanceof Fd || t3 instanceof zd)) {
        var i2 = t3.acroField.getValue(), o2 = null !== (n2 = r2.get(i2)) && void 0 !== n2 ? n2 : r2.get(Co.of("Off"));
        o2 instanceof No && (r2 = o2);
      }
      if (!(r2 instanceof No)) {
        var a2 = t3.getName();
        throw new Error("Failed to extract appearance ref for: " + a2);
      }
      return r2;
    }, t2.prototype.findOrCreateNonTerminals = function(t3) {
      for (var e2 = [this.acroForm], n2 = 0, r2 = t3.length; n2 < r2; n2++) {
        var i2 = t3[n2];
        if (!i2) throw new _c(i2);
        var o2 = e2[0], a2 = e2[1], s2 = this.findNonTerminal(i2, o2);
        if (s2) e2 = s2;
        else {
          var h2 = Xh.create(this.doc.context);
          h2.setPartialName(i2), h2.setParent(a2);
          var l2 = this.doc.context.register(h2.dict);
          o2.addField(l2), e2 = [h2, l2];
        }
      }
      return e2;
    }, t2.prototype.findNonTerminal = function(t3, e2) {
      for (var n2 = e2 instanceof ll ? this.acroForm.getFields() : tl(e2.Kids()), r2 = 0, i2 = n2.length; r2 < i2; r2++) {
        var o2 = n2[r2], a2 = o2[0], s2 = o2[1];
        if (a2.getPartialName() === t3) {
          if (a2 instanceof Xh) return [a2, s2];
          throw new Hc(t3);
        }
      }
    }, t2.of = function(e2, n2) {
      return new t2(e2, n2);
    }, t2;
  })();
  var Nd = function(t2, e2, n2) {
    return t2 instanceof Jh ? Kd.of(t2, e2, n2) : t2 instanceof Lh ? Fd.of(t2, e2, n2) : t2 instanceof _h ? Cd.of(t2, e2, n2) : t2 instanceof $h ? Ad.of(t2, e2, n2) : t2 instanceof Yh ? Od.of(t2, e2, n2) : t2 instanceof Qh ? zd.of(t2, e2, n2) : t2 instanceof Zh ? Td.of(t2, e2, n2) : void 0;
  };
  var Pd = function(t2) {
    if (0 === t2.length) throw new Error("PDF field names must not be empty strings");
    for (var e2 = t2.split("."), n2 = 0, r2 = e2.length; n2 < r2; n2++) if ("" === e2[n2]) throw new Error('Periods in PDF field names must be separated by at least one character: "' + t2 + '"');
    return 1 === e2.length ? { nonTerminal: [], terminal: e2[0] } : { nonTerminal: e2.slice(0, e2.length - 1), terminal: e2[e2.length - 1] };
  };
  var Dd = function(t2, e2, n2) {
    for (var r2 = t2[0], i2 = t2[1], o2 = e2[0], a2 = e2[1], s2 = r2.normalizedEntries(), h2 = tl("Kids" in s2 ? s2.Kids : s2.Fields), l2 = 0, u2 = h2.length; l2 < u2; l2++) if (h2[l2][0].getPartialName() === n2) throw new Hc(n2);
    r2.addField(a2), o2.setParent(i2);
  };
  var jd = { "4A0": [4767.87, 6740.79], "2A0": [3370.39, 4767.87], A0: [2383.94, 3370.39], A1: [1683.78, 2383.94], A2: [1190.55, 1683.78], A3: [841.89, 1190.55], A4: [595.28, 841.89], A5: [419.53, 595.28], A6: [297.64, 419.53], A7: [209.76, 297.64], A8: [147.4, 209.76], A9: [104.88, 147.4], A10: [73.7, 104.88], B0: [2834.65, 4008.19], B1: [2004.09, 2834.65], B2: [1417.32, 2004.09], B3: [1000.63, 1417.32], B4: [708.66, 1000.63], B5: [498.9, 708.66], B6: [354.33, 498.9], B7: [249.45, 354.33], B8: [175.75, 249.45], B9: [124.72, 175.75], B10: [87.87, 124.72], C0: [2599.37, 3676.54], C1: [1836.85, 2599.37], C2: [1298.27, 1836.85], C3: [918.43, 1298.27], C4: [649.13, 918.43], C5: [459.21, 649.13], C6: [323.15, 459.21], C7: [229.61, 323.15], C8: [161.57, 229.61], C9: [113.39, 161.57], C10: [79.37, 113.39], RA0: [2437.8, 3458.27], RA1: [1729.13, 2437.8], RA2: [1218.9, 1729.13], RA3: [864.57, 1218.9], RA4: [609.45, 864.57], SRA0: [2551.18, 3628.35], SRA1: [1814.17, 2551.18], SRA2: [1275.59, 1814.17], SRA3: [907.09, 1275.59], SRA4: [637.8, 907.09], Executive: [521.86, 756], Folio: [612, 936], Legal: [612, 1008], Letter: [612, 792], Tabloid: [792, 1224] };
  !(function(t2) {
    t2[t2.Fastest = 1 / 0] = "Fastest", t2[t2.Fast = 1500] = "Fast", t2[t2.Medium = 500] = "Medium", t2[t2.Slow = 100] = "Slow";
  })(Rd || (Rd = {}));
  var Ed;
  var Id = (function() {
    function t2(t3, e2, n2) {
      this.alreadyEmbedded = false, this.ref = t3, this.doc = e2, this.embedder = n2;
    }
    return t2.prototype.embed = function() {
      return r(this, void 0, void 0, (function() {
        var t3, e2, n2, r2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              return this.alreadyEmbedded ? [3, 2] : [4, this.embedder.embedIntoContext(this.doc.context, this.ref)];
            case 1:
              t3 = i2.sent(), this.doc.catalog.has(Co.of("Names")) || this.doc.catalog.set(Co.of("Names"), this.doc.context.obj({})), (e2 = this.doc.catalog.lookup(Co.of("Names"), zo)).has(Co.of("EmbeddedFiles")) || e2.set(Co.of("EmbeddedFiles"), this.doc.context.obj({})), (n2 = e2.lookup(Co.of("EmbeddedFiles"), zo)).has(Co.of("Names")) || n2.set(Co.of("Names"), this.doc.context.obj([])), (r2 = n2.lookup(Co.of("Names"), go)).push(Qo.fromText(this.embedder.fileName)), r2.push(t3), this.doc.catalog.has(Co.of("AF")) || this.doc.catalog.set(Co.of("AF"), this.doc.context.obj([])), this.doc.catalog.lookup(Co.of("AF"), go).push(t3), this.alreadyEmbedded = true, i2.label = 2;
            case 2:
              return [2];
          }
        }));
      }));
    }, t2.of = function(e2, n2, r2) {
      return new t2(e2, n2, r2);
    }, t2;
  })();
  var Md = (function() {
    function t2(t3, e2, n2) {
      this.alreadyEmbedded = false, this.ref = t3, this.doc = e2, this.embedder = n2;
    }
    return t2.prototype.embed = function() {
      return r(this, void 0, void 0, (function() {
        var t3, e2, n2, r2, o2, a2, s2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              return this.alreadyEmbedded ? [3, 2] : (t3 = this.doc, e2 = t3.catalog, n2 = t3.context, [4, this.embedder.embedIntoContext(this.doc.context, this.ref)]);
            case 1:
              r2 = i2.sent(), e2.has(Co.of("Names")) || e2.set(Co.of("Names"), n2.obj({})), (o2 = e2.lookup(Co.of("Names"), zo)).has(Co.of("JavaScript")) || o2.set(Co.of("JavaScript"), n2.obj({})), (a2 = o2.lookup(Co.of("JavaScript"), zo)).has(Co.of("Names")) || a2.set(Co.of("Names"), n2.obj([])), (s2 = a2.lookup(Co.of("Names"), go)).push(Qo.fromText(this.embedder.scriptName)), s2.push(r2), this.alreadyEmbedded = true, i2.label = 2;
            case 2:
              return [2];
          }
        }));
      }));
    }, t2.of = function(e2, n2, r2) {
      return new t2(e2, n2, r2);
    }, t2;
  })();
  var Ud = (function() {
    function t2(t3, e2) {
      this.script = t3, this.scriptName = e2;
    }
    return t2.for = function(e2, n2) {
      return new t2(e2, n2);
    }, t2.prototype.embedIntoContext = function(t3, e2) {
      return r(this, void 0, void 0, (function() {
        var n2;
        return i(this, (function(r2) {
          return n2 = t3.obj({ Type: "Action", S: "JavaScript", JS: Qo.fromText(this.script) }), e2 ? (t3.assign(e2, n2), [2, e2]) : [2, t3.register(n2)];
        }));
      }));
    }, t2;
  })();
  var Vd = (function() {
    function t2(t3, e2, n2) {
      var r2 = this;
      if (this.defaultWordBreaks = [" "], this.computePages = function() {
        var t4 = [];
        return r2.catalog.Pages().traverse((function(e3, n3) {
          if (e3 instanceof Wo) {
            var i2 = r2.pageMap.get(e3);
            i2 || (i2 = qd.of(e3, n3, r2), r2.pageMap.set(e3, i2)), t4.push(i2);
          }
        })), t4;
      }, this.getOrCreateForm = function() {
        var t4 = r2.catalog.getOrCreateAcroForm();
        return Bd.of(t4, r2);
      }, Pn(t3, "context", [[Vo, "PDFContext"]]), Pn(e2, "ignoreEncryption", ["boolean"]), this.context = t3, this.catalog = t3.lookup(t3.trailerInfo.Root), this.isEncrypted = !!t3.lookup(t3.trailerInfo.Encrypt), this.pageCache = Gn.populatedBy(this.computePages), this.pageMap = /* @__PURE__ */ new Map(), this.formCache = Gn.populatedBy(this.getOrCreateForm), this.fonts = [], this.images = [], this.embeddedPages = [], this.embeddedFiles = [], this.javaScripts = [], !e2 && this.isEncrypted) throw new Uc();
      n2 && this.updateInfoDict();
    }
    return t2.load = function(e2, n2) {
      return void 0 === n2 && (n2 = {}), r(this, void 0, void 0, (function() {
        var r2, o2, a2, s2, h2, l2, u2, c2, d2, f2, p2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              return r2 = n2.ignoreEncryption, o2 = void 0 !== r2 && r2, a2 = n2.parseSpeed, s2 = void 0 === a2 ? Rd.Slow : a2, h2 = n2.throwOnInvalidObject, l2 = void 0 !== h2 && h2, u2 = n2.updateMetadata, c2 = void 0 === u2 || u2, d2 = n2.capNumbers, f2 = void 0 !== d2 && d2, Pn(e2, "pdf", ["string", Uint8Array, ArrayBuffer]), Pn(o2, "ignoreEncryption", ["boolean"]), Pn(s2, "parseSpeed", ["number"]), Pn(l2, "throwOnInvalidObject", ["boolean"]), p2 = X(e2), [4, Rl.forBytesWithOptions(p2, s2, l2, f2).parseDocument()];
            case 1:
              return [2, new t2(i2.sent(), o2, c2)];
          }
        }));
      }));
    }, t2.create = function(e2) {
      return void 0 === e2 && (e2 = {}), r(this, void 0, void 0, (function() {
        var n2, r2, o2, a2, s2, h2;
        return i(this, (function(i2) {
          return n2 = e2.updateMetadata, r2 = void 0 === n2 || n2, o2 = Vo.create(), a2 = cl.withContext(o2), s2 = o2.register(a2), h2 = ul.withContextAndPages(o2, s2), o2.trailerInfo.Root = o2.register(h2), [2, new t2(o2, false, r2)];
        }));
      }));
    }, t2.prototype.registerFontkit = function(t3) {
      this.fontkit = t3;
    }, t2.prototype.getForm = function() {
      var t3 = this.formCache.access();
      return t3.hasXFA() && (console.warn("Removing XFA form data as pdf-lib does not support reading or writing XFA"), t3.deleteXFA()), t3;
    }, t2.prototype.getTitle = function() {
      var t3 = this.getInfoDict().lookup(Co.Title);
      if (t3) return Wd(t3), t3.decodeText();
    }, t2.prototype.getAuthor = function() {
      var t3 = this.getInfoDict().lookup(Co.Author);
      if (t3) return Wd(t3), t3.decodeText();
    }, t2.prototype.getSubject = function() {
      var t3 = this.getInfoDict().lookup(Co.Subject);
      if (t3) return Wd(t3), t3.decodeText();
    }, t2.prototype.getKeywords = function() {
      var t3 = this.getInfoDict().lookup(Co.Keywords);
      if (t3) return Wd(t3), t3.decodeText();
    }, t2.prototype.getCreator = function() {
      var t3 = this.getInfoDict().lookup(Co.Creator);
      if (t3) return Wd(t3), t3.decodeText();
    }, t2.prototype.getProducer = function() {
      var t3 = this.getInfoDict().lookup(Co.Producer);
      if (t3) return Wd(t3), t3.decodeText();
    }, t2.prototype.getCreationDate = function() {
      var t3 = this.getInfoDict().lookup(Co.CreationDate);
      if (t3) return Wd(t3), t3.decodeDate();
    }, t2.prototype.getModificationDate = function() {
      var t3 = this.getInfoDict().lookup(Co.ModDate);
      if (t3) return Wd(t3), t3.decodeDate();
    }, t2.prototype.setTitle = function(t3, e2) {
      Pn(t3, "title", ["string"]);
      var n2 = Co.of("Title");
      (this.getInfoDict().set(n2, Qo.fromText(t3)), null == e2 ? void 0 : e2.showInWindowTitleBar) && this.catalog.getOrCreateViewerPreferences().setDisplayDocTitle(true);
    }, t2.prototype.setAuthor = function(t3) {
      Pn(t3, "author", ["string"]);
      var e2 = Co.of("Author");
      this.getInfoDict().set(e2, Qo.fromText(t3));
    }, t2.prototype.setSubject = function(t3) {
      Pn(t3, "author", ["string"]);
      var e2 = Co.of("Subject");
      this.getInfoDict().set(e2, Qo.fromText(t3));
    }, t2.prototype.setKeywords = function(t3) {
      Pn(t3, "keywords", [Array]);
      var e2 = Co.of("Keywords");
      this.getInfoDict().set(e2, Qo.fromText(t3.join(" ")));
    }, t2.prototype.setCreator = function(t3) {
      Pn(t3, "creator", ["string"]);
      var e2 = Co.of("Creator");
      this.getInfoDict().set(e2, Qo.fromText(t3));
    }, t2.prototype.setProducer = function(t3) {
      Pn(t3, "creator", ["string"]);
      var e2 = Co.of("Producer");
      this.getInfoDict().set(e2, Qo.fromText(t3));
    }, t2.prototype.setLanguage = function(t3) {
      Pn(t3, "language", ["string"]);
      var e2 = Co.of("Lang");
      this.catalog.set(e2, ia.of(t3));
    }, t2.prototype.setCreationDate = function(t3) {
      Pn(t3, "creationDate", [[Date, "Date"]]);
      var e2 = Co.of("CreationDate");
      this.getInfoDict().set(e2, ia.fromDate(t3));
    }, t2.prototype.setModificationDate = function(t3) {
      Pn(t3, "modificationDate", [[Date, "Date"]]);
      var e2 = Co.of("ModDate");
      this.getInfoDict().set(e2, ia.fromDate(t3));
    }, t2.prototype.getPageCount = function() {
      return void 0 === this.pageCount && (this.pageCount = this.getPages().length), this.pageCount;
    }, t2.prototype.getPages = function() {
      return this.pageCache.access();
    }, t2.prototype.getPage = function(t3) {
      var e2 = this.getPages();
      return En(t3, "index", 0, e2.length - 1), e2[t3];
    }, t2.prototype.getPageIndices = function() {
      return G(0, this.getPageCount());
    }, t2.prototype.removePage = function(t3) {
      var e2 = this.getPageCount();
      if (0 === this.pageCount) throw new qc();
      En(t3, "index", 0, e2 - 1), this.catalog.removeLeafNode(t3), this.pageCount = e2 - 1;
    }, t2.prototype.addPage = function(t3) {
      return Pn(t3, "page", ["undefined", [qd, "PDFPage"], Array]), this.insertPage(this.getPageCount(), t3);
    }, t2.prototype.insertPage = function(t3, e2) {
      var n2 = this.getPageCount();
      if (En(t3, "index", 0, n2), Pn(e2, "page", ["undefined", [qd, "PDFPage"], Array]), !e2 || Array.isArray(e2)) {
        var r2 = Array.isArray(e2) ? e2 : jd.A4;
        (e2 = qd.create(this)).setSize.apply(e2, r2);
      } else if (e2.doc !== this) throw new Wc();
      var i2 = this.catalog.insertLeafNode(e2.ref, t3);
      return e2.node.setParent(i2), this.pageMap.set(e2.node, e2), this.pageCache.invalidate(), this.pageCount = n2 + 1, e2;
    }, t2.prototype.copyPages = function(e2, n2) {
      return r(this, void 0, void 0, (function() {
        var r2, o2, a2, s2, h2, l2, u2, c2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              return Pn(e2, "srcDoc", [[t2, "PDFDocument"]]), Pn(n2, "indices", [Array]), [4, e2.flush()];
            case 1:
              for (i2.sent(), r2 = qo.for(e2.context, this.context), o2 = e2.getPages(), a2 = new Array(n2.length), s2 = 0, h2 = n2.length; s2 < h2; s2++) l2 = o2[n2[s2]], u2 = r2.copy(l2.node), c2 = this.context.register(u2), a2[s2] = qd.of(u2, c2, this);
              return [2, a2];
          }
        }));
      }));
    }, t2.prototype.copy = function() {
      return r(this, void 0, void 0, (function() {
        var e2, n2, r2, o2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              return [4, t2.create()];
            case 1:
              return [4, (e2 = i2.sent()).copyPages(this, this.getPageIndices())];
            case 2:
              for (n2 = i2.sent(), r2 = 0, o2 = n2.length; r2 < o2; r2++) e2.addPage(n2[r2]);
              return void 0 !== this.getAuthor() && e2.setAuthor(this.getAuthor()), void 0 !== this.getCreationDate() && e2.setCreationDate(this.getCreationDate()), void 0 !== this.getCreator() && e2.setCreator(this.getCreator()), void 0 !== this.getModificationDate() && e2.setModificationDate(this.getModificationDate()), void 0 !== this.getProducer() && e2.setProducer(this.getProducer()), void 0 !== this.getSubject() && e2.setSubject(this.getSubject()), void 0 !== this.getTitle() && e2.setTitle(this.getTitle()), e2.defaultWordBreaks = this.defaultWordBreaks, [2, e2];
          }
        }));
      }));
    }, t2.prototype.addJavaScript = function(t3, e2) {
      Pn(t3, "name", ["string"]), Pn(e2, "script", ["string"]);
      var n2 = Ud.for(e2, t3), r2 = this.context.nextRef(), i2 = Md.of(r2, this, n2);
      this.javaScripts.push(i2);
    }, t2.prototype.attach = function(t3, e2, n2) {
      return void 0 === n2 && (n2 = {}), r(this, void 0, void 0, (function() {
        var r2, o2, a2, s2;
        return i(this, (function(i2) {
          return Pn(t3, "attachment", ["string", Uint8Array, ArrayBuffer]), Pn(e2, "name", ["string"]), Dn(n2.mimeType, "mimeType", ["string"]), Dn(n2.description, "description", ["string"]), Dn(n2.creationDate, "options.creationDate", [Date]), Dn(n2.modificationDate, "options.modificationDate", [Date]), Tn(n2.afRelationship, "options.afRelationship", Zo), r2 = X(t3), o2 = ha.for(r2, e2, n2), a2 = this.context.nextRef(), s2 = Id.of(a2, this, o2), this.embeddedFiles.push(s2), [2];
        }));
      }));
    }, t2.prototype.embedFont = function(t3, e2) {
      return void 0 === e2 && (e2 = {}), r(this, void 0, void 0, (function() {
        var n2, r2, o2, a2, s2, h2, l2, u2, c2, d2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              return n2 = e2.subset, r2 = void 0 !== n2 && n2, o2 = e2.customName, a2 = e2.features, Pn(t3, "font", ["string", Uint8Array, ArrayBuffer]), Pn(r2, "subset", ["boolean"]), xn(t3) ? (s2 = $o.for(t3, o2), [3, 7]) : [3, 1];
            case 1:
              return _(t3) ? (h2 = X(t3), l2 = this.assertFontkit(), r2 ? [4, aa.for(l2, h2, o2, a2)] : [3, 3]) : [3, 6];
            case 2:
              return u2 = i2.sent(), [3, 5];
            case 3:
              return [4, oa.for(l2, h2, o2, a2)];
            case 4:
              u2 = i2.sent(), i2.label = 5;
            case 5:
              return s2 = u2, [3, 7];
            case 6:
              throw new TypeError("`font` must be one of `StandardFonts | string | Uint8Array | ArrayBuffer`");
            case 7:
              return c2 = this.context.nextRef(), d2 = bd.of(c2, this, s2), this.fonts.push(d2), [2, d2];
          }
        }));
      }));
    }, t2.prototype.embedStandardFont = function(t3, e2) {
      if (Pn(t3, "font", ["string"]), !xn(t3)) throw new TypeError("`font` must be one of type `StandardFonts`");
      var n2 = $o.for(t3, e2), r2 = this.context.nextRef(), i2 = bd.of(r2, this, n2);
      return this.fonts.push(i2), i2;
    }, t2.prototype.embedJpg = function(t3) {
      return r(this, void 0, void 0, (function() {
        var e2, n2, r2, o2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              return Pn(t3, "jpg", ["string", Uint8Array, ArrayBuffer]), e2 = X(t3), [4, ca.for(e2)];
            case 1:
              return n2 = i2.sent(), r2 = this.context.nextRef(), o2 = wd.of(r2, this, n2), this.images.push(o2), [2, o2];
          }
        }));
      }));
    }, t2.prototype.embedPng = function(t3) {
      return r(this, void 0, void 0, (function() {
        var e2, n2, r2, o2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              return Pn(t3, "png", ["string", Uint8Array, ArrayBuffer]), e2 = X(t3), [4, dh.for(e2)];
            case 1:
              return n2 = i2.sent(), r2 = this.context.nextRef(), o2 = wd.of(r2, this, n2), this.images.push(o2), [2, o2];
          }
        }));
      }));
    }, t2.prototype.embedPdf = function(e2, n2) {
      return void 0 === n2 && (n2 = [0]), r(this, void 0, void 0, (function() {
        var r2, o2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              return Pn(e2, "pdf", ["string", Uint8Array, ArrayBuffer, [t2, "PDFDocument"]]), Pn(n2, "indices", [Array]), e2 instanceof t2 ? (r2 = e2, [3, 3]) : [3, 1];
            case 1:
              return [4, t2.load(e2)];
            case 2:
              r2 = i2.sent(), i2.label = 3;
            case 3:
              return o2 = H(r2.getPages(), n2), [2, this.embedPages(o2)];
          }
        }));
      }));
    }, t2.prototype.embedPage = function(t3, e2, n2) {
      return r(this, void 0, void 0, (function() {
        return i(this, (function(r2) {
          switch (r2.label) {
            case 0:
              return Pn(t3, "page", [[qd, "PDFPage"]]), [4, this.embedPages([t3], [e2], [n2])];
            case 1:
              return [2, r2.sent()[0]];
          }
        }));
      }));
    }, t2.prototype.embedPages = function(t3, e2, n2) {
      return void 0 === e2 && (e2 = []), void 0 === n2 && (n2 = []), r(this, void 0, void 0, (function() {
        var r2, o2, a2, s2, h2, l2, u2, c2, d2, f2, p2, g2, v2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              if (0 === t3.length) return [2, []];
              for (l2 = 0, u2 = t3.length - 1; l2 < u2; l2++) if (r2 = t3[l2], o2 = t3[l2 + 1], r2.node.context !== o2.node.context) throw new tr();
              a2 = t3[0].node.context, s2 = a2 === this.context ? function(t4) {
                return t4;
              } : qo.for(a2, this.context).copy, h2 = new Array(t3.length), l2 = 0, u2 = t3.length, i2.label = 1;
            case 1:
              return l2 < u2 ? (c2 = s2(t3[l2].node), d2 = e2[l2], f2 = n2[l2], [4, Oh.for(c2, d2, f2)]) : [3, 4];
            case 2:
              p2 = i2.sent(), g2 = this.context.nextRef(), h2[l2] = md.of(g2, this, p2), i2.label = 3;
            case 3:
              return l2++, [3, 1];
            case 4:
              return (v2 = this.embeddedPages).push.apply(v2, h2), [2, h2];
          }
        }));
      }));
    }, t2.prototype.flush = function() {
      return r(this, void 0, void 0, (function() {
        return i(this, (function(t3) {
          switch (t3.label) {
            case 0:
              return [4, this.embedAll(this.fonts)];
            case 1:
              return t3.sent(), [4, this.embedAll(this.images)];
            case 2:
              return t3.sent(), [4, this.embedAll(this.embeddedPages)];
            case 3:
              return t3.sent(), [4, this.embedAll(this.embeddedFiles)];
            case 4:
              return t3.sent(), [4, this.embedAll(this.javaScripts)];
            case 5:
              return t3.sent(), [2];
          }
        }));
      }));
    }, t2.prototype.save = function(t3) {
      return void 0 === t3 && (t3 = {}), r(this, void 0, void 0, (function() {
        var e2, n2, r2, o2, a2, s2, h2, l2, u2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              return e2 = t3.useObjectStreams, n2 = void 0 === e2 || e2, r2 = t3.addDefaultPage, o2 = void 0 === r2 || r2, a2 = t3.objectsPerTick, s2 = void 0 === a2 ? 50 : a2, h2 = t3.updateFieldAppearances, l2 = void 0 === h2 || h2, Pn(n2, "useObjectStreams", ["boolean"]), Pn(o2, "addDefaultPage", ["boolean"]), Pn(s2, "objectsPerTick", ["number"]), Pn(l2, "updateFieldAppearances", ["boolean"]), o2 && 0 === this.getPageCount() && this.addPage(), l2 && (u2 = this.formCache.getValue()) && u2.updateFieldAppearances(), [4, this.flush()];
            case 1:
              return i2.sent(), [2, (n2 ? Jo : _o).forContext(this.context, s2).serializeToBuffer()];
          }
        }));
      }));
    }, t2.prototype.saveAsBase64 = function(t3) {
      return void 0 === t3 && (t3 = {}), r(this, void 0, void 0, (function() {
        var e2, n2, r2, o2, a2;
        return i(this, (function(i2) {
          switch (i2.label) {
            case 0:
              return e2 = t3.dataUri, n2 = void 0 !== e2 && e2, r2 = (function(t4, e3) {
                var n3 = {};
                for (var r3 in t4) Object.prototype.hasOwnProperty.call(t4, r3) && e3.indexOf(r3) < 0 && (n3[r3] = t4[r3]);
                if (null != t4 && "function" == typeof Object.getOwnPropertySymbols) {
                  var i3 = 0;
                  for (r3 = Object.getOwnPropertySymbols(t4); i3 < r3.length; i3++) e3.indexOf(r3[i3]) < 0 && Object.prototype.propertyIsEnumerable.call(t4, r3[i3]) && (n3[r3[i3]] = t4[r3[i3]]);
                }
                return n3;
              })(t3, ["dataUri"]), Pn(n2, "dataUri", ["boolean"]), [4, this.save(r2)];
            case 1:
              return o2 = i2.sent(), a2 = u(o2), [2, n2 ? "data:application/pdf;base64," + a2 : a2];
          }
        }));
      }));
    }, t2.prototype.findPageForAnnotationRef = function(t3) {
      for (var e2 = this.getPages(), n2 = 0, r2 = e2.length; n2 < r2; n2++) {
        var i2 = e2[n2], o2 = i2.node.Annots();
        if (void 0 !== (null == o2 ? void 0 : o2.indexOf(t3))) return i2;
      }
    }, t2.prototype.embedAll = function(t3) {
      return r(this, void 0, void 0, (function() {
        var e2, n2;
        return i(this, (function(r2) {
          switch (r2.label) {
            case 0:
              e2 = 0, n2 = t3.length, r2.label = 1;
            case 1:
              return e2 < n2 ? [4, t3[e2].embed()] : [3, 4];
            case 2:
              r2.sent(), r2.label = 3;
            case 3:
              return e2++, [3, 1];
            case 4:
              return [2];
          }
        }));
      }));
    }, t2.prototype.updateInfoDict = function() {
      var t3 = "pdf-lib (https://github.com/Hopding/pdf-lib)", e2 = /* @__PURE__ */ new Date(), n2 = this.getInfoDict();
      this.setProducer(t3), this.setModificationDate(e2), n2.get(Co.of("Creator")) || this.setCreator(t3), n2.get(Co.of("CreationDate")) || this.setCreationDate(e2);
    }, t2.prototype.getInfoDict = function() {
      var t3 = this.context.lookup(this.context.trailerInfo.Info);
      if (t3 instanceof zo) return t3;
      var e2 = this.context.obj({});
      return this.context.trailerInfo.Info = this.context.register(e2), e2;
    }, t2.prototype.assertFontkit = function() {
      if (!this.fontkit) throw new Vc();
      return this.fontkit;
    }, t2;
  })();
  function Wd(t2) {
    if (!(t2 instanceof Qo || t2 instanceof ia)) throw new Xn([Qo, ia], t2);
  }
  !(function(t2) {
    t2.Normal = "Normal", t2.Multiply = "Multiply", t2.Screen = "Screen", t2.Overlay = "Overlay", t2.Darken = "Darken", t2.Lighten = "Lighten", t2.ColorDodge = "ColorDodge", t2.ColorBurn = "ColorBurn", t2.HardLight = "HardLight", t2.SoftLight = "SoftLight", t2.Difference = "Difference", t2.Exclusion = "Exclusion";
  })(Ed || (Ed = {}));
  var qd = (function() {
    function t2(t3, e2, n2) {
      this.fontSize = 24, this.fontColor = tc(0, 0, 0), this.lineHeight = 24, this.x = 0, this.y = 0, Pn(t3, "leafNode", [[Wo, "PDFPageLeaf"]]), Pn(e2, "ref", [[No, "PDFRef"]]), Pn(n2, "doc", [[Vd, "PDFDocument"]]), this.node = t3, this.ref = e2, this.doc = n2;
    }
    return t2.prototype.setRotation = function(t3) {
      var e2 = Ll(t3);
      Mn(e2, "degreesAngle", 90), this.node.set(Co.of("Rotate"), this.doc.context.obj(e2));
    }, t2.prototype.getRotation = function() {
      var t3 = this.node.Rotate();
      return Ml(t3 ? t3.asNumber() : 0);
    }, t2.prototype.setSize = function(t3, e2) {
      Pn(t3, "width", ["number"]), Pn(e2, "height", ["number"]);
      var n2 = this.getMediaBox();
      this.setMediaBox(n2.x, n2.y, t3, e2);
      var r2 = this.getCropBox(), i2 = this.getBleedBox(), o2 = this.getTrimBox(), a2 = this.getArtBox(), s2 = this.node.CropBox(), h2 = this.node.BleedBox(), l2 = this.node.TrimBox(), u2 = this.node.ArtBox();
      s2 && kn(r2, n2) && this.setCropBox(n2.x, n2.y, t3, e2), h2 && kn(i2, n2) && this.setBleedBox(n2.x, n2.y, t3, e2), l2 && kn(o2, n2) && this.setTrimBox(n2.x, n2.y, t3, e2), u2 && kn(a2, n2) && this.setArtBox(n2.x, n2.y, t3, e2);
    }, t2.prototype.setWidth = function(t3) {
      Pn(t3, "width", ["number"]), this.setSize(t3, this.getSize().height);
    }, t2.prototype.setHeight = function(t3) {
      Pn(t3, "height", ["number"]), this.setSize(this.getSize().width, t3);
    }, t2.prototype.setMediaBox = function(t3, e2, n2, r2) {
      Pn(t3, "x", ["number"]), Pn(e2, "y", ["number"]), Pn(n2, "width", ["number"]), Pn(r2, "height", ["number"]);
      var i2 = this.doc.context.obj([t3, e2, t3 + n2, e2 + r2]);
      this.node.set(Co.MediaBox, i2);
    }, t2.prototype.setCropBox = function(t3, e2, n2, r2) {
      Pn(t3, "x", ["number"]), Pn(e2, "y", ["number"]), Pn(n2, "width", ["number"]), Pn(r2, "height", ["number"]);
      var i2 = this.doc.context.obj([t3, e2, t3 + n2, e2 + r2]);
      this.node.set(Co.CropBox, i2);
    }, t2.prototype.setBleedBox = function(t3, e2, n2, r2) {
      Pn(t3, "x", ["number"]), Pn(e2, "y", ["number"]), Pn(n2, "width", ["number"]), Pn(r2, "height", ["number"]);
      var i2 = this.doc.context.obj([t3, e2, t3 + n2, e2 + r2]);
      this.node.set(Co.BleedBox, i2);
    }, t2.prototype.setTrimBox = function(t3, e2, n2, r2) {
      Pn(t3, "x", ["number"]), Pn(e2, "y", ["number"]), Pn(n2, "width", ["number"]), Pn(r2, "height", ["number"]);
      var i2 = this.doc.context.obj([t3, e2, t3 + n2, e2 + r2]);
      this.node.set(Co.TrimBox, i2);
    }, t2.prototype.setArtBox = function(t3, e2, n2, r2) {
      Pn(t3, "x", ["number"]), Pn(e2, "y", ["number"]), Pn(n2, "width", ["number"]), Pn(r2, "height", ["number"]);
      var i2 = this.doc.context.obj([t3, e2, t3 + n2, e2 + r2]);
      this.node.set(Co.ArtBox, i2);
    }, t2.prototype.getSize = function() {
      var t3 = this.getMediaBox();
      return { width: t3.width, height: t3.height };
    }, t2.prototype.getWidth = function() {
      return this.getSize().width;
    }, t2.prototype.getHeight = function() {
      return this.getSize().height;
    }, t2.prototype.getMediaBox = function() {
      return this.node.MediaBox().asRectangle();
    }, t2.prototype.getCropBox = function() {
      var t3, e2 = this.node.CropBox();
      return null !== (t3 = null == e2 ? void 0 : e2.asRectangle()) && void 0 !== t3 ? t3 : this.getMediaBox();
    }, t2.prototype.getBleedBox = function() {
      var t3, e2 = this.node.BleedBox();
      return null !== (t3 = null == e2 ? void 0 : e2.asRectangle()) && void 0 !== t3 ? t3 : this.getCropBox();
    }, t2.prototype.getTrimBox = function() {
      var t3, e2 = this.node.TrimBox();
      return null !== (t3 = null == e2 ? void 0 : e2.asRectangle()) && void 0 !== t3 ? t3 : this.getCropBox();
    }, t2.prototype.getArtBox = function() {
      var t3, e2 = this.node.ArtBox();
      return null !== (t3 = null == e2 ? void 0 : e2.asRectangle()) && void 0 !== t3 ? t3 : this.getCropBox();
    }, t2.prototype.translateContent = function(t3, e2) {
      Pn(t3, "x", ["number"]), Pn(e2, "y", ["number"]), this.node.normalize(), this.getContentStream();
      var n2 = this.createContentStream(fu(), tu(t3, e2)), r2 = this.doc.context.register(n2), i2 = this.createContentStream(pu()), o2 = this.doc.context.register(i2);
      this.node.wrapContentStreams(r2, o2);
    }, t2.prototype.scale = function(t3, e2) {
      Pn(t3, "x", ["number"]), Pn(e2, "y", ["number"]), this.setSize(this.getWidth() * t3, this.getHeight() * e2), this.scaleContent(t3, e2), this.scaleAnnotations(t3, e2);
    }, t2.prototype.scaleContent = function(t3, e2) {
      Pn(t3, "x", ["number"]), Pn(e2, "y", ["number"]), this.node.normalize(), this.getContentStream();
      var n2 = this.createContentStream(fu(), eu(t3, e2)), r2 = this.doc.context.register(n2), i2 = this.createContentStream(pu()), o2 = this.doc.context.register(i2);
      this.node.wrapContentStreams(r2, o2);
    }, t2.prototype.scaleAnnotations = function(t3, e2) {
      Pn(t3, "x", ["number"]), Pn(e2, "y", ["number"]);
      var n2 = this.node.Annots();
      if (n2) for (var r2 = 0; r2 < n2.size(); r2++) {
        var i2 = n2.lookup(r2);
        i2 instanceof zo && this.scaleAnnot(i2, t3, e2);
      }
    }, t2.prototype.resetPosition = function() {
      this.getContentStream(false), this.x = 0, this.y = 0;
    }, t2.prototype.setFont = function(t3) {
      Pn(t3, "font", [[bd, "PDFFont"]]), this.font = t3, this.fontKey = this.node.newFontDictionary(this.font.name, this.font.ref);
    }, t2.prototype.setFontSize = function(t3) {
      Pn(t3, "fontSize", ["number"]), this.fontSize = t3;
    }, t2.prototype.setFontColor = function(t3) {
      Pn(t3, "fontColor", [[Object, "Color"]]), this.fontColor = t3;
    }, t2.prototype.setLineHeight = function(t3) {
      Pn(t3, "lineHeight", ["number"]), this.lineHeight = t3;
    }, t2.prototype.getPosition = function() {
      return { x: this.x, y: this.y };
    }, t2.prototype.getX = function() {
      return this.x;
    }, t2.prototype.getY = function() {
      return this.y;
    }, t2.prototype.moveTo = function(t3, e2) {
      Pn(t3, "x", ["number"]), Pn(e2, "y", ["number"]), this.x = t3, this.y = e2;
    }, t2.prototype.moveDown = function(t3) {
      Pn(t3, "yDecrease", ["number"]), this.y -= t3;
    }, t2.prototype.moveUp = function(t3) {
      Pn(t3, "yIncrease", ["number"]), this.y += t3;
    }, t2.prototype.moveLeft = function(t3) {
      Pn(t3, "xDecrease", ["number"]), this.x -= t3;
    }, t2.prototype.moveRight = function(t3) {
      Pn(t3, "xIncrease", ["number"]), this.x += t3;
    }, t2.prototype.pushOperators = function() {
      for (var t3 = [], e2 = 0; e2 < arguments.length; e2++) t3[e2] = arguments[e2];
      jn(t3, "operator", [[Po, "PDFOperator"]]);
      var n2 = this.getContentStream();
      n2.push.apply(n2, t3);
    }, t2.prototype.drawText = function(t3, e2) {
      var n2, r2, i2, o2, a2, s2, h2;
      void 0 === e2 && (e2 = {}), Pn(t3, "text", ["string"]), Dn(e2.color, "options.color", [[Object, "Color"]]), In(e2.opacity, "opacity.opacity", 0, 1), Dn(e2.font, "options.font", [[bd, "PDFFont"]]), Dn(e2.size, "options.size", ["number"]), Dn(e2.rotate, "options.rotate", [[Object, "Rotation"]]), Dn(e2.xSkew, "options.xSkew", [[Object, "Rotation"]]), Dn(e2.ySkew, "options.ySkew", [[Object, "Rotation"]]), Dn(e2.x, "options.x", ["number"]), Dn(e2.y, "options.y", ["number"]), Dn(e2.lineHeight, "options.lineHeight", ["number"]), Dn(e2.maxWidth, "options.maxWidth", ["number"]), Dn(e2.wordBreaks, "options.wordBreaks", [Array]), Tn(e2.blendMode, "options.blendMode", Ed);
      for (var l2 = this.setOrEmbedFont(e2.font), u2 = l2.oldFont, c2 = l2.newFont, d2 = l2.newFontKey, f2 = e2.size || this.fontSize, p2 = e2.wordBreaks || this.doc.defaultWordBreaks, g2 = void 0 === e2.maxWidth ? T(F(t3)) : N(t3, p2, e2.maxWidth, (function(t4) {
        return c2.widthOfTextAtSize(t4, f2);
      })), v2 = new Array(g2.length), y2 = 0, m2 = g2.length; y2 < m2; y2++) v2[y2] = c2.encodeText(g2[y2]);
      var b2 = this.maybeEmbedGraphicsState({ opacity: e2.opacity, blendMode: e2.blendMode }), w2 = this.getContentStream();
      w2.push.apply(w2, kc(v2, { color: null !== (n2 = e2.color) && void 0 !== n2 ? n2 : this.fontColor, font: d2, size: f2, rotate: null !== (r2 = e2.rotate) && void 0 !== r2 ? r2 : Ml(0), xSkew: null !== (i2 = e2.xSkew) && void 0 !== i2 ? i2 : Ml(0), ySkew: null !== (o2 = e2.ySkew) && void 0 !== o2 ? o2 : Ml(0), x: null !== (a2 = e2.x) && void 0 !== a2 ? a2 : this.x, y: null !== (s2 = e2.y) && void 0 !== s2 ? s2 : this.y, lineHeight: null !== (h2 = e2.lineHeight) && void 0 !== h2 ? h2 : this.lineHeight, graphicsState: b2 })), e2.font && (u2 ? this.setFont(u2) : this.resetFont());
    }, t2.prototype.drawImage = function(t3, e2) {
      var n2, r2, i2, o2, a2, s2, h2;
      void 0 === e2 && (e2 = {}), Pn(t3, "image", [[wd, "PDFImage"]]), Dn(e2.x, "options.x", ["number"]), Dn(e2.y, "options.y", ["number"]), Dn(e2.width, "options.width", ["number"]), Dn(e2.height, "options.height", ["number"]), Dn(e2.rotate, "options.rotate", [[Object, "Rotation"]]), Dn(e2.xSkew, "options.xSkew", [[Object, "Rotation"]]), Dn(e2.ySkew, "options.ySkew", [[Object, "Rotation"]]), In(e2.opacity, "opacity.opacity", 0, 1), Tn(e2.blendMode, "options.blendMode", Ed);
      var l2 = this.node.newXObject("Image", t3.ref), u2 = this.maybeEmbedGraphicsState({ opacity: e2.opacity, blendMode: e2.blendMode }), c2 = this.getContentStream();
      c2.push.apply(c2, Sc(l2, { x: null !== (n2 = e2.x) && void 0 !== n2 ? n2 : this.x, y: null !== (r2 = e2.y) && void 0 !== r2 ? r2 : this.y, width: null !== (i2 = e2.width) && void 0 !== i2 ? i2 : t3.size().width, height: null !== (o2 = e2.height) && void 0 !== o2 ? o2 : t3.size().height, rotate: null !== (a2 = e2.rotate) && void 0 !== a2 ? a2 : Ml(0), xSkew: null !== (s2 = e2.xSkew) && void 0 !== s2 ? s2 : Ml(0), ySkew: null !== (h2 = e2.ySkew) && void 0 !== h2 ? h2 : Ml(0), graphicsState: u2 }));
    }, t2.prototype.drawPage = function(t3, e2) {
      var n2, r2, i2, o2, a2;
      void 0 === e2 && (e2 = {}), Pn(t3, "embeddedPage", [[md, "PDFEmbeddedPage"]]), Dn(e2.x, "options.x", ["number"]), Dn(e2.y, "options.y", ["number"]), Dn(e2.xScale, "options.xScale", ["number"]), Dn(e2.yScale, "options.yScale", ["number"]), Dn(e2.width, "options.width", ["number"]), Dn(e2.height, "options.height", ["number"]), Dn(e2.rotate, "options.rotate", [[Object, "Rotation"]]), Dn(e2.xSkew, "options.xSkew", [[Object, "Rotation"]]), Dn(e2.ySkew, "options.ySkew", [[Object, "Rotation"]]), In(e2.opacity, "opacity.opacity", 0, 1), Tn(e2.blendMode, "options.blendMode", Ed);
      var s2 = this.node.newXObject("EmbeddedPdfPage", t3.ref), h2 = this.maybeEmbedGraphicsState({ opacity: e2.opacity, blendMode: e2.blendMode }), l2 = void 0 !== e2.width ? e2.width / t3.width : void 0 !== e2.xScale ? e2.xScale : 1, u2 = void 0 !== e2.height ? e2.height / t3.height : void 0 !== e2.yScale ? e2.yScale : 1, c2 = this.getContentStream();
      c2.push.apply(c2, Fc(s2, { x: null !== (n2 = e2.x) && void 0 !== n2 ? n2 : this.x, y: null !== (r2 = e2.y) && void 0 !== r2 ? r2 : this.y, xScale: l2, yScale: u2, rotate: null !== (i2 = e2.rotate) && void 0 !== i2 ? i2 : Ml(0), xSkew: null !== (o2 = e2.xSkew) && void 0 !== o2 ? o2 : Ml(0), ySkew: null !== (a2 = e2.ySkew) && void 0 !== a2 ? a2 : Ml(0), graphicsState: h2 }));
    }, t2.prototype.drawSvgPath = function(t3, e2) {
      var n2, r2, i2, o2, a2, s2, h2, l2, u2;
      void 0 === e2 && (e2 = {}), Pn(t3, "path", ["string"]), Dn(e2.x, "options.x", ["number"]), Dn(e2.y, "options.y", ["number"]), Dn(e2.scale, "options.scale", ["number"]), Dn(e2.rotate, "options.rotate", [[Object, "Rotation"]]), Dn(e2.borderWidth, "options.borderWidth", ["number"]), Dn(e2.color, "options.color", [[Object, "Color"]]), In(e2.opacity, "opacity.opacity", 0, 1), Dn(e2.borderColor, "options.borderColor", [[Object, "Color"]]), Dn(e2.borderDashArray, "options.borderDashArray", [Array]), Dn(e2.borderDashPhase, "options.borderDashPhase", ["number"]), Tn(e2.borderLineCap, "options.borderLineCap", El), In(e2.borderOpacity, "options.borderOpacity", 0, 1), Tn(e2.blendMode, "options.blendMode", Ed);
      var c2 = this.maybeEmbedGraphicsState({ opacity: e2.opacity, borderOpacity: e2.borderOpacity, blendMode: e2.blendMode });
      "color" in e2 || "borderColor" in e2 || (e2.borderColor = tc(0, 0, 0));
      var d2 = this.getContentStream();
      d2.push.apply(d2, Rc(t3, { x: null !== (n2 = e2.x) && void 0 !== n2 ? n2 : this.x, y: null !== (r2 = e2.y) && void 0 !== r2 ? r2 : this.y, scale: e2.scale, rotate: null !== (i2 = e2.rotate) && void 0 !== i2 ? i2 : Ml(0), color: null !== (o2 = e2.color) && void 0 !== o2 ? o2 : void 0, borderColor: null !== (a2 = e2.borderColor) && void 0 !== a2 ? a2 : void 0, borderWidth: null !== (s2 = e2.borderWidth) && void 0 !== s2 ? s2 : 0, borderDashArray: null !== (h2 = e2.borderDashArray) && void 0 !== h2 ? h2 : void 0, borderDashPhase: null !== (l2 = e2.borderDashPhase) && void 0 !== l2 ? l2 : void 0, borderLineCap: null !== (u2 = e2.borderLineCap) && void 0 !== u2 ? u2 : void 0, graphicsState: c2 }));
    }, t2.prototype.drawLine = function(t3) {
      var e2, n2, r2, i2, o2;
      Pn(t3.start, "options.start", [[Object, "{ x: number, y: number }"]]), Pn(t3.end, "options.end", [[Object, "{ x: number, y: number }"]]), Pn(t3.start.x, "options.start.x", ["number"]), Pn(t3.start.y, "options.start.y", ["number"]), Pn(t3.end.x, "options.end.x", ["number"]), Pn(t3.end.y, "options.end.y", ["number"]), Dn(t3.thickness, "options.thickness", ["number"]), Dn(t3.color, "options.color", [[Object, "Color"]]), Dn(t3.dashArray, "options.dashArray", [Array]), Dn(t3.dashPhase, "options.dashPhase", ["number"]), Tn(t3.lineCap, "options.lineCap", El), In(t3.opacity, "opacity.opacity", 0, 1), Tn(t3.blendMode, "options.blendMode", Ed);
      var a2 = this.maybeEmbedGraphicsState({ borderOpacity: t3.opacity, blendMode: t3.blendMode });
      "color" in t3 || (t3.color = tc(0, 0, 0));
      var s2 = this.getContentStream();
      s2.push.apply(s2, Cc({ start: t3.start, end: t3.end, thickness: null !== (e2 = t3.thickness) && void 0 !== e2 ? e2 : 1, color: null !== (n2 = t3.color) && void 0 !== n2 ? n2 : void 0, dashArray: null !== (r2 = t3.dashArray) && void 0 !== r2 ? r2 : void 0, dashPhase: null !== (i2 = t3.dashPhase) && void 0 !== i2 ? i2 : void 0, lineCap: null !== (o2 = t3.lineCap) && void 0 !== o2 ? o2 : void 0, graphicsState: a2 }));
    }, t2.prototype.drawRectangle = function(t3) {
      var e2, n2, r2, i2, o2, a2, s2, h2, l2, u2, c2, d2, f2;
      void 0 === t3 && (t3 = {}), Dn(t3.x, "options.x", ["number"]), Dn(t3.y, "options.y", ["number"]), Dn(t3.width, "options.width", ["number"]), Dn(t3.height, "options.height", ["number"]), Dn(t3.rotate, "options.rotate", [[Object, "Rotation"]]), Dn(t3.xSkew, "options.xSkew", [[Object, "Rotation"]]), Dn(t3.ySkew, "options.ySkew", [[Object, "Rotation"]]), Dn(t3.borderWidth, "options.borderWidth", ["number"]), Dn(t3.color, "options.color", [[Object, "Color"]]), In(t3.opacity, "opacity.opacity", 0, 1), Dn(t3.borderColor, "options.borderColor", [[Object, "Color"]]), Dn(t3.borderDashArray, "options.borderDashArray", [Array]), Dn(t3.borderDashPhase, "options.borderDashPhase", ["number"]), Tn(t3.borderLineCap, "options.borderLineCap", El), In(t3.borderOpacity, "options.borderOpacity", 0, 1), Tn(t3.blendMode, "options.blendMode", Ed);
      var p2 = this.maybeEmbedGraphicsState({ opacity: t3.opacity, borderOpacity: t3.borderOpacity, blendMode: t3.blendMode });
      "color" in t3 || "borderColor" in t3 || (t3.color = tc(0, 0, 0));
      var g2 = this.getContentStream();
      g2.push.apply(g2, Ac({ x: null !== (e2 = t3.x) && void 0 !== e2 ? e2 : this.x, y: null !== (n2 = t3.y) && void 0 !== n2 ? n2 : this.y, width: null !== (r2 = t3.width) && void 0 !== r2 ? r2 : 150, height: null !== (i2 = t3.height) && void 0 !== i2 ? i2 : 100, rotate: null !== (o2 = t3.rotate) && void 0 !== o2 ? o2 : Ml(0), xSkew: null !== (a2 = t3.xSkew) && void 0 !== a2 ? a2 : Ml(0), ySkew: null !== (s2 = t3.ySkew) && void 0 !== s2 ? s2 : Ml(0), borderWidth: null !== (h2 = t3.borderWidth) && void 0 !== h2 ? h2 : 0, color: null !== (l2 = t3.color) && void 0 !== l2 ? l2 : void 0, borderColor: null !== (u2 = t3.borderColor) && void 0 !== u2 ? u2 : void 0, borderDashArray: null !== (c2 = t3.borderDashArray) && void 0 !== c2 ? c2 : void 0, borderDashPhase: null !== (d2 = t3.borderDashPhase) && void 0 !== d2 ? d2 : void 0, graphicsState: p2, borderLineCap: null !== (f2 = t3.borderLineCap) && void 0 !== f2 ? f2 : void 0 }));
    }, t2.prototype.drawSquare = function(t3) {
      void 0 === t3 && (t3 = {});
      var e2 = t3.size;
      Dn(e2, "size", ["number"]), this.drawRectangle(n(n({}, t3), { width: e2, height: e2 }));
    }, t2.prototype.drawEllipse = function(t3) {
      var e2, n2, r2, i2, o2, a2, s2, h2, l2, u2, c2;
      void 0 === t3 && (t3 = {}), Dn(t3.x, "options.x", ["number"]), Dn(t3.y, "options.y", ["number"]), Dn(t3.xScale, "options.xScale", ["number"]), Dn(t3.yScale, "options.yScale", ["number"]), Dn(t3.rotate, "options.rotate", [[Object, "Rotation"]]), Dn(t3.color, "options.color", [[Object, "Color"]]), In(t3.opacity, "opacity.opacity", 0, 1), Dn(t3.borderColor, "options.borderColor", [[Object, "Color"]]), In(t3.borderOpacity, "options.borderOpacity", 0, 1), Dn(t3.borderWidth, "options.borderWidth", ["number"]), Dn(t3.borderDashArray, "options.borderDashArray", [Array]), Dn(t3.borderDashPhase, "options.borderDashPhase", ["number"]), Tn(t3.borderLineCap, "options.borderLineCap", El), Tn(t3.blendMode, "options.blendMode", Ed);
      var d2 = this.maybeEmbedGraphicsState({ opacity: t3.opacity, borderOpacity: t3.borderOpacity, blendMode: t3.blendMode });
      "color" in t3 || "borderColor" in t3 || (t3.color = tc(0, 0, 0));
      var f2 = this.getContentStream();
      f2.push.apply(f2, Oc({ x: null !== (e2 = t3.x) && void 0 !== e2 ? e2 : this.x, y: null !== (n2 = t3.y) && void 0 !== n2 ? n2 : this.y, xScale: null !== (r2 = t3.xScale) && void 0 !== r2 ? r2 : 100, yScale: null !== (i2 = t3.yScale) && void 0 !== i2 ? i2 : 100, rotate: null !== (o2 = t3.rotate) && void 0 !== o2 ? o2 : void 0, color: null !== (a2 = t3.color) && void 0 !== a2 ? a2 : void 0, borderColor: null !== (s2 = t3.borderColor) && void 0 !== s2 ? s2 : void 0, borderWidth: null !== (h2 = t3.borderWidth) && void 0 !== h2 ? h2 : 0, borderDashArray: null !== (l2 = t3.borderDashArray) && void 0 !== l2 ? l2 : void 0, borderDashPhase: null !== (u2 = t3.borderDashPhase) && void 0 !== u2 ? u2 : void 0, borderLineCap: null !== (c2 = t3.borderLineCap) && void 0 !== c2 ? c2 : void 0, graphicsState: d2 }));
    }, t2.prototype.drawCircle = function(t3) {
      void 0 === t3 && (t3 = {});
      var e2 = t3.size, r2 = void 0 === e2 ? 100 : e2;
      Dn(r2, "size", ["number"]), this.drawEllipse(n(n({}, t3), { xScale: r2, yScale: r2 }));
    }, t2.prototype.setOrEmbedFont = function(t3) {
      var e2 = this.font, n2 = this.fontKey;
      return t3 ? this.setFont(t3) : this.getFont(), { oldFont: e2, oldFontKey: n2, newFont: this.font, newFontKey: this.fontKey };
    }, t2.prototype.getFont = function() {
      if (!this.font || !this.fontKey) {
        var t3 = this.doc.embedStandardFont(xd.Helvetica);
        this.setFont(t3);
      }
      return [this.font, this.fontKey];
    }, t2.prototype.resetFont = function() {
      this.font = void 0, this.fontKey = void 0;
    }, t2.prototype.getContentStream = function(t3) {
      return void 0 === t3 && (t3 = true), t3 && this.contentStream || (this.contentStream = this.createContentStream(), this.contentStreamRef = this.doc.context.register(this.contentStream), this.node.addContentStream(this.contentStreamRef)), this.contentStream;
    }, t2.prototype.createContentStream = function() {
      for (var t3 = [], e2 = 0; e2 < arguments.length; e2++) t3[e2] = arguments[e2];
      var n2 = this.doc.context.obj({}), r2 = Io.of(n2, t3);
      return r2;
    }, t2.prototype.maybeEmbedGraphicsState = function(t3) {
      var e2 = t3.opacity, n2 = t3.borderOpacity, r2 = t3.blendMode;
      if (void 0 !== e2 || void 0 !== n2 || void 0 !== r2) {
        var i2 = this.doc.context.obj({ Type: "ExtGState", ca: e2, CA: n2, BM: r2 });
        return this.node.newExtGState("GS", i2);
      }
    }, t2.prototype.scaleAnnot = function(t3, e2, n2) {
      for (var r2 = ["RD", "CL", "Vertices", "QuadPoints", "L", "Rect"], i2 = 0, o2 = r2.length; i2 < o2; i2++) {
        var a2 = t3.lookup(Co.of(r2[i2]));
        a2 instanceof go && a2.scalePDFNumbers(e2, n2);
      }
      var s2 = t3.lookup(Co.of("InkList"));
      if (s2 instanceof go) for (i2 = 0, o2 = s2.size(); i2 < o2; i2++) {
        var h2 = s2.lookup(i2);
        h2 instanceof go && h2.scalePDFNumbers(e2, n2);
      }
    }, t2.of = function(e2, n2, r2) {
      return new t2(e2, n2, r2);
    }, t2.create = function(e2) {
      Pn(e2, "doc", [[Vd, "PDFDocument"]]);
      var n2 = No.of(-1), r2 = Wo.withContextAndParent(e2.context, n2);
      return new t2(r2, e2.context.register(r2), e2);
    }, t2;
  })();
  var Kd = (function(t2) {
    function n2(e2, n3, r2) {
      var i2 = t2.call(this, e2, n3, r2) || this;
      return Pn(e2, "acroButton", [[Jh, "PDFAcroPushButton"]]), i2.acroField = e2, i2;
    }
    return e(n2, t2), n2.prototype.setImage = function(t3, e2) {
      void 0 === e2 && (e2 = $c.Center);
      for (var n3 = this.acroField.getWidgets(), r2 = 0, i2 = n3.length; r2 < i2; r2++) {
        var o2 = n3[r2], a2 = this.createImageAppearanceStream(o2, t3, e2);
        this.updateWidgetAppearances(o2, { normal: a2 });
      }
      this.markAsClean();
    }, n2.prototype.setFontSize = function(t3) {
      Vn(t3, "fontSize"), this.acroField.setFontSize(t3), this.markAsDirty();
    }, n2.prototype.addToPage = function(t3, e2, n3) {
      var r2, i2, o2, a2, s2, h2, l2, u2, c2, d2, f2;
      Dn(t3, "text", ["string"]), Dn(e2, "page", [[qd, "PDFPage"]]), kd(n3);
      var p2 = this.createWidget({ x: (null !== (r2 = null == n3 ? void 0 : n3.x) && void 0 !== r2 ? r2 : 0) - (null !== (i2 = null == n3 ? void 0 : n3.borderWidth) && void 0 !== i2 ? i2 : 0) / 2, y: (null !== (o2 = null == n3 ? void 0 : n3.y) && void 0 !== o2 ? o2 : 0) - (null !== (a2 = null == n3 ? void 0 : n3.borderWidth) && void 0 !== a2 ? a2 : 0) / 2, width: null !== (s2 = null == n3 ? void 0 : n3.width) && void 0 !== s2 ? s2 : 100, height: null !== (h2 = null == n3 ? void 0 : n3.height) && void 0 !== h2 ? h2 : 50, textColor: null !== (l2 = null == n3 ? void 0 : n3.textColor) && void 0 !== l2 ? l2 : tc(0, 0, 0), backgroundColor: null !== (u2 = null == n3 ? void 0 : n3.backgroundColor) && void 0 !== u2 ? u2 : tc(0.75, 0.75, 0.75), borderColor: null == n3 ? void 0 : n3.borderColor, borderWidth: null !== (c2 = null == n3 ? void 0 : n3.borderWidth) && void 0 !== c2 ? c2 : 0, rotate: null !== (d2 = null == n3 ? void 0 : n3.rotate) && void 0 !== d2 ? d2 : Ml(0), caption: t3, hidden: null == n3 ? void 0 : n3.hidden, page: e2.ref }), g2 = this.doc.context.register(p2.dict);
      this.acroField.addWidget(g2);
      var v2 = null !== (f2 = null == n3 ? void 0 : n3.font) && void 0 !== f2 ? f2 : this.doc.getForm().getDefaultFont();
      this.updateWidgetAppearance(p2, v2), e2.node.addAnnot(g2);
    }, n2.prototype.needsAppearancesUpdate = function() {
      var t3;
      if (this.isDirty()) return true;
      for (var e2 = this.acroField.getWidgets(), n3 = 0, r2 = e2.length; n3 < r2; n3++) {
        if (!((null === (t3 = e2[n3].getAppearances()) || void 0 === t3 ? void 0 : t3.normal) instanceof To)) return true;
      }
      return false;
    }, n2.prototype.defaultUpdateAppearances = function(t3) {
      Pn(t3, "font", [[bd, "PDFFont"]]), this.updateAppearances(t3);
    }, n2.prototype.updateAppearances = function(t3, e2) {
      Pn(t3, "font", [[bd, "PDFFont"]]), Dn(e2, "provider", [Function]);
      for (var n3 = this.acroField.getWidgets(), r2 = 0, i2 = n3.length; r2 < i2; r2++) {
        var o2 = n3[r2];
        this.updateWidgetAppearance(o2, t3, e2);
      }
    }, n2.prototype.updateWidgetAppearance = function(t3, e2, n3) {
      var r2 = ad((null != n3 ? n3 : pd)(this, t3, e2));
      this.updateWidgetAppearanceWithFont(t3, e2, r2);
    }, n2.of = function(t3, e2, r2) {
      return new n2(t3, e2, r2);
    }, n2;
  })(Sd);

  // Scribd-Download/engines/studocu/lib/diagnostics.js
  var has = (text, markers) => markers.some((marker) => text.includes(marker));
  function classifyLoadFailure(title, bodyText, currentUrl) {
    const url = String(currentUrl || "").toLowerCase();
    const combined = `${String(title || "").toLowerCase()}
${String(bodyText || "").toLowerCase()}`;
    if (has(combined, [
      "just a moment",
      "checking your browser",
      "verify you are human",
      "attention required",
      "cf-chl",
      "enable javascript and cookies"
    ])) {
      return {
        code: "bot-check",
        message: 'Scribd is showing a "verify you are human" check. Open scribd.com in a tab, pass the check, then try again.'
      };
    }
    if (has(combined, ["access denied", "403 forbidden", "blocked"])) {
      return {
        code: "denied",
        message: "Scribd denied access from this network. VPNs and data-centre IP addresses are often blocked."
      };
    }
    if (has(combined, [
      "document not found",
      "can't display this document",
      "can\u2019t display this document",
      "page not found",
      "404",
      "no longer available",
      "has been removed"
    ])) {
      return { code: "not-found", message: "The document was not found. It may have been deleted or made private." };
    }
    if (url.includes("secret_password")) {
      return { code: "bad-password", message: "The secret_password in this shared link may be wrong or expired." };
    }
    if (combined.includes("private")) {
      return {
        code: "private",
        message: "The document is private. Use the full shared link, including its secret_password part."
      };
    }
    if (url.includes("/login") || combined.includes("log in") || combined.includes("sign in")) {
      return { code: "login", message: "Scribd asked for a login. This document may need a Scribd account." };
    }
    return {
      code: "no-pages",
      message: "The Scribd viewer did not load any pages. The connection may be slow, or Scribd may be busy. Try again."
    };
  }

  // Scribd-Download/engines/studocu/lib/page-scripts.js
  function pageInfo() {
    const manager = window.docManager;
    const managed = manager && manager.pages ? Object.values(manager.pages).filter(Boolean) : [];
    const outer = document.querySelectorAll(".outer_page").length;
    return {
      count: Math.max(outer, managed.length),
      hasManager: managed.length > 0,
      maxWidth: Math.max(0, ...managed.map((page) => Number(page.origWidth) || 0))
    };
  }
  function failureInfo() {
    return {
      title: document.title || "",
      body: document.body ? document.body.innerText.slice(0, 4e3) : "",
      url: location.href
    };
  }
  function preparePage() {
    const close = [
      '[class*="cookie"] [class*="close"]',
      '[class*="cookie"] [class*="dismiss"]',
      '[class*="consent"] [class*="close"]',
      '[class*="consent"] [class*="dismiss"]',
      'button[aria-label="Close"]',
      'button[aria-label="Dismiss"]'
    ];
    for (const selector of close) {
      try {
        document.querySelectorAll(selector).forEach((button) => button.click());
      } catch {
      }
    }
    const remove = [
      "#onetrust-consent-sdk",
      "#onetrust-banner-sdk",
      ".cc-window",
      ".cc-banner",
      '[class*="osano-cm"]',
      '[id*="osano"]',
      ".toolbar_top",
      ".toolbar_bottom"
    ];
    for (const selector of remove) {
      try {
        document.querySelectorAll(selector).forEach((element) => element.remove());
      } catch {
      }
    }
    document.querySelectorAll(".document_scroller").forEach((element) => {
      element.setAttribute("data-scribd-print-root", "true");
      Object.assign(element.style, {
        position: "static",
        top: "auto",
        bottom: "auto",
        left: "auto",
        right: "auto",
        overflow: "visible",
        maxHeight: "none",
        height: "auto",
        margin: "0",
        padding: "0"
      });
    });
    document.getElementById("scribd-dl-print-styles")?.remove();
    const style = document.createElement("style");
    style.id = "scribd-dl-print-styles";
    style.textContent = `
    [class*="cookie"], [class*="Cookie"], [class*="consent"], [class*="Consent"], [class*="gdpr"],
    [id*="cookie"], [id*="consent"], [class*="osano-cm"], [id*="osano"] { display: none !important; }
    [data-scribd-print-root="true"], .document_scroller {
      position: static !important; inset: auto !important; overflow: visible !important;
      height: auto !important; max-height: none !important; margin: 0 !important; padding: 0 !important;
    }
    @media print {
      html, body { margin: 0 !important; padding: 0 !important;
        -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      .toolbar_top, .toolbar_bottom { display: none !important; }
      mjx-container, .MathJax, .katex, math, svg { visibility: visible !important; overflow: visible !important; }
    }`;
    document.head.appendChild(style);
    return true;
  }
  function startBatch(pageNumbers) {
    const manager = window.docManager;
    if (!manager || !manager.pages) return { supported: false };
    const failed = [];
    for (const pageNum of pageNumbers) {
      const page = manager.pages[pageNum];
      if (!page) {
        failed.push({ pageNum, reason: "page object missing" });
        continue;
      }
      try {
        if (!page.innerPageElem && !page.loadHasStarted) page.load();
      } catch (error) {
        failed.push({ pageNum, reason: String(error) });
      }
    }
    return { supported: true, failed };
  }
  function checkBatch(pageNumbers) {
    const manager = window.docManager;
    const ready = [];
    for (const pageNum of pageNumbers) {
      const page = manager && manager.pages ? manager.pages[pageNum] : null;
      if (!page || !page.innerPageElem) continue;
      try {
        page.display();
        if (!page._imagesTurnedOn) page.turnOnImages();
      } catch {
      }
      const images = Array.from(page.innerPageElem.querySelectorAll("img"));
      if (images.every((image) => image.complete)) ready.push(pageNum);
    }
    const fonts = document.fonts ? document.fonts.status === "loaded" : true;
    return { ready, fonts };
  }
  function releaseBatch(pageNumbers) {
    const manager = window.docManager;
    if (!manager || !manager.pages) return;
    for (const pageNum of pageNumbers) {
      const page = manager.pages[pageNum];
      if (!page) continue;
      try {
        page.remove();
      } catch {
        document.querySelector(`#outer_page_${pageNum} .newpage`)?.remove();
      }
    }
  }
  function isolatePage(pageNum) {
    const target = document.getElementById(`outer_page_${pageNum}`);
    if (!target) return null;
    document.getElementById("scribd-dl-isolate")?.remove();
    document.querySelectorAll("[data-scribd-dl-target]").forEach((page) => page.removeAttribute("data-scribd-dl-target"));
    const rect = target.getBoundingClientRect();
    const width = Math.ceil(rect.width);
    const height = Math.ceil(rect.height);
    if (!width || !height) return null;
    target.setAttribute("data-scribd-dl-target", "true");
    const style = document.createElement("style");
    style.id = "scribd-dl-isolate";
    style.textContent = `
    @page { size: ${width}px ${height}px; margin: 0; }
    @media print {
      html, body {
        width: ${width}px !important; height: ${height}px !important;
        min-width: ${width}px !important; min-height: ${height}px !important;
        max-width: ${width}px !important; max-height: ${height}px !important;
        margin: 0 !important; padding: 0 !important; overflow: hidden !important;
      }
      .outer_page { display: none !important; }
      .outer_page[data-scribd-dl-target="true"] {
        display: block !important; visibility: visible !important; position: absolute !important;
        top: 0 !important; left: 0 !important; right: auto !important; bottom: auto !important;
        width: ${width}px !important; height: ${height}px !important;
        min-width: 0 !important; min-height: 0 !important; max-width: none !important; max-height: none !important;
        margin: 0 !important; padding: 0 !important; transform: none !important;
        break-before: auto !important; break-after: auto !important; break-inside: auto !important;
        overflow: hidden !important;
      }
    }`;
    document.head.appendChild(style);
    return { width, height };
  }
  function extractPages(pageNumbers, idPrefix = "outer_page_") {
    const scaleCache = /* @__PURE__ */ new Map();
    const measure = document.createElement("canvas").getContext("2d");
    function ownScale(element) {
      const transform = getComputedStyle(element).transform;
      if (!transform || transform === "none") return 1;
      const match = transform.match(/matrix(3d)?\(([^)]+)\)/);
      if (!match) return 1;
      const values = match[2].split(",").map(parseFloat);
      return Math.hypot(values[0], values[1]) || 1;
    }
    function cumulativeScale(element, root) {
      if (!element || element === root.parentElement) return 1;
      if (scaleCache.has(element)) return scaleCache.get(element);
      const scale = ownScale(element) * cumulativeScale(element.parentElement, root);
      scaleCache.set(element, scale);
      return scale;
    }
    function fontName(fontFamily) {
      const names = fontFamily.split(",").map((name) => name.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
      return names.find((name) => !/^ff[0-9a-z]+$/i.test(name)) || names[0] || "";
    }
    function layerZ(element) {
      const layer = element.closest(".text_layer, .image_layer");
      return layer ? parseInt(getComputedStyle(layer).zIndex, 10) || 0 : 0;
    }
    function clipFractions(image) {
      const clip = getComputedStyle(image).clip;
      const width = image.offsetWidth;
      const height = image.offsetHeight;
      const crop = { top: 0, right: 1, bottom: 1, left: 0 };
      const match = clip && clip.match(/rect\(([^)]+)\)/);
      if (!match || !width || !height) return crop;
      const parts = match[1].split(/[,\s]+/).filter(Boolean);
      if (parts.length !== 4) return crop;
      const value = (part, fallback, total) => part === "auto" ? fallback : Math.min(1, Math.max(0, parseFloat(part) / total));
      crop.top = value(parts[0], 0, height);
      crop.right = value(parts[1], 1, width);
      crop.bottom = value(parts[2], 1, height);
      crop.left = value(parts[3], 0, width);
      return crop;
    }
    return pageNumbers.map((pageNum) => {
      const outer = document.getElementById(`${idPrefix}${pageNum}`);
      if (!outer) return { pageNum, width: 0, height: 0, runs: [], images: [] };
      const base = outer.getBoundingClientRect();
      const textRoots = outer.querySelectorAll(".text_layer");
      const roots = textRoots.length ? Array.from(textRoots) : [outer];
      const runs = [];
      for (const root of roots) {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let node;
        while (node = walker.nextNode()) {
          const text = node.textContent;
          if (!text) continue;
          const parent = node.parentElement;
          const style = getComputedStyle(parent);
          if (style.visibility === "hidden" || style.display === "none") continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          const rect = range.getBoundingClientRect();
          if (rect.width === 0 && rect.height === 0) continue;
          const scale = cumulativeScale(parent, outer);
          const size = parseFloat(style.fontSize) * scale;
          const weight = parseInt(style.fontWeight, 10) || 400;
          const family = fontName(style.fontFamily);
          let visibleWidth = 0;
          let fallbackWidth = 0;
          let visibleLeft = 0;
          measure.font = `${style.fontStyle} ${weight} ${size}px "${family}"`;
          const spaceWidth = measure.measureText(" ").width;
          const trimmed = text.replace(/\s+$/, "");
          const lead = trimmed.length - trimmed.replace(/^\s+/, "").length;
          if (trimmed.length > lead) {
            const visibleRange = document.createRange();
            visibleRange.setStart(node, lead);
            visibleRange.setEnd(node, trimmed.length);
            const visibleRect = visibleRange.getBoundingClientRect();
            visibleWidth = visibleRect.width;
            visibleLeft = visibleRect.left - base.left;
            fallbackWidth = measure.measureText(trimmed.slice(lead).replace(/ /g, " ")).width;
          }
          runs.push({
            text,
            vx: visibleLeft,
            vw: visibleWidth,
            fw: fallbackWidth,
            sw: spaceWidth,
            x: rect.left - base.left,
            y: rect.top - base.top,
            w: rect.width,
            size,
            color: style.color,
            font: family,
            bold: weight >= 600 || /bold|black|heavy/i.test(family),
            italic: style.fontStyle !== "normal" || /italic|oblique/i.test(family),
            spacing: (parseFloat(style.letterSpacing) || 0) * scale,
            z: layerZ(parent)
          });
        }
      }
      const images = Array.from(outer.querySelectorAll("img")).map((image) => {
        const rect = image.getBoundingClientRect();
        const crop = clipFractions(image);
        const left = Math.max(rect.left + crop.left * rect.width, base.left);
        const right = Math.min(rect.left + crop.right * rect.width, base.right);
        const top = Math.max(rect.top + crop.top * rect.height, base.top);
        const bottom = Math.min(rect.top + crop.bottom * rect.height, base.bottom);
        return {
          src: image.currentSrc || image.src || "",
          x: left - base.left,
          y: top - base.top,
          w: right - left,
          h: bottom - top,
          z: layerZ(image),
          crop: rect.width && rect.height ? {
            left: (left - rect.left) / rect.width,
            top: (top - rect.top) / rect.height,
            right: (rect.right - right) / rect.width,
            bottom: (rect.bottom - bottom) / rect.height
          } : null
        };
      }).filter((image) => image.src && image.w >= 1 && image.h >= 1 && image.w * image.h >= 16);
      return { pageNum, width: base.width, height: base.height, runs, images };
    });
  }

  // Scribd-Download/engines/studocu/lib/studocu-scripts.js
  function studocuInfo() {
    const pages = document.querySelectorAll("#page-container > [data-page-index]");
    return { count: pages.length };
  }
  function studocuPrepare() {
    document.querySelectorAll("[data-scribd-downloader]").forEach((el2) => el2.remove());
    document.getElementById("sdl-style")?.remove();
    const style = document.createElement("style");
    style.id = "sdl-style";
    style.textContent = `
    #sdl-root { position: absolute; left: -100000px; top: 0; }
    #sdl-root .sdl-page { position: relative; overflow: hidden; background: #fff; }
    #sdl-root .sdl-page > .pf {
      position: absolute !important; top: 0; left: 0; margin: 0 !important;
      box-shadow: none !important; transform-origin: 0 0;
    }
    @media print {
      html, body {
        margin: 0 !important; padding: 0 !important; background: #fff !important;
        height: auto !important; overflow: visible !important;
        -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;
      }
      html > *:not(head):not(body), body > *:not(#sdl-root) { display: none !important; }
      #sdl-root { position: static !important; }
      #sdl-root .sdl-page { display: none !important; }
      #sdl-root .sdl-page[data-sdl-target] { display: block !important; }
    }`;
    document.head.appendChild(style);
    if (!document.getElementById("sdl-root")) {
      const root = document.createElement("div");
      root.id = "sdl-root";
      root.className = "p2hv";
      document.body.appendChild(root);
    }
    return true;
  }
  function studocuLoadPage(index) {
    const wrapper = document.querySelectorAll("#page-container > [data-page-index]")[index];
    if (!wrapper) return { exists: false, loaded: false };
    wrapper.scrollIntoView({ block: "center" });
    const content = wrapper.querySelector(".pc");
    if (!content) {
      const blurred = Array.from(wrapper.querySelectorAll("img")).some((image) => /\/blurred\//.test(image.src));
      return { exists: true, loaded: false, locked: blurred };
    }
    const images = Array.from(content.querySelectorAll("img"));
    const fonts = document.fonts ? document.fonts.status === "loaded" : true;
    return { exists: true, loaded: images.every((image) => image.complete) && fonts };
  }
  function studocuClonePage(index, pageNum) {
    const wrapper = document.querySelectorAll("#page-container > [data-page-index]")[index];
    const page = wrapper && wrapper.querySelector(".pf");
    const root = document.getElementById("sdl-root");
    if (!page || !root) return null;
    const scale = 4 / 3;
    const width = page.offsetWidth;
    const height = page.offsetHeight;
    if (!width || !height) return null;
    const box = document.createElement("div");
    box.className = "sdl-page";
    box.id = `sdl-page-${pageNum}`;
    box.style.width = `${Math.ceil(width * scale)}px`;
    box.style.height = `${Math.ceil(height * scale)}px`;
    const copy = page.cloneNode(true);
    copy.style.transform = `scale(${scale})`;
    box.appendChild(copy);
    root.appendChild(box);
    return { width: Math.ceil(width * scale), height: Math.ceil(height * scale) };
  }
  function studocuCloneReady(pageNum) {
    const box = document.getElementById(`sdl-page-${pageNum}`);
    if (!box) return false;
    return Array.from(box.querySelectorAll("img")).every((image) => image.complete);
  }
  function studocuIsolate(pageNum) {
    const box = document.getElementById(`sdl-page-${pageNum}`);
    if (!box) return null;
    document.querySelectorAll("#sdl-root [data-sdl-target]").forEach((el2) => el2.removeAttribute("data-sdl-target"));
    box.setAttribute("data-sdl-target", "true");
    const width = parseInt(box.style.width, 10);
    const height = parseInt(box.style.height, 10);
    document.getElementById("sdl-page-size")?.remove();
    const style = document.createElement("style");
    style.id = "sdl-page-size";
    style.textContent = `@page { size: ${width}px ${height}px; margin: 0; }`;
    document.head.appendChild(style);
    return { width, height };
  }
  function studocuRemoveClone(pageNum) {
    document.getElementById(`sdl-page-${pageNum}`)?.remove();
  }

  // Scribd-Download/engines/studocu/lib/engine.js
  var CancelledError = class extends Error {
    constructor() {
      super("Cancelled");
      this.name = "CancelledError";
    }
  };
  var BATCH_SIZE = 8;
  var READY_TIMEOUT_MS = 45e3;
  var PAGE_TIMEOUT_MS = 6e4;
  var TAB_LOAD_TIMEOUT_MS = 6e4;
  var STUDOCU_PAGE_WAIT_MS = 8e3;
  var STUDOCU_LOCKED_WAIT_MS = 1200;
  var sleep = (ms2) => new Promise((resolve) => setTimeout(resolve, ms2));
  function base64ToBytes(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i2 = 0; i2 < binary.length; i2++) bytes[i2] = binary.charCodeAt(i2);
    return bytes;
  }
  function waitForTabLoad(tabId) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => done(), TAB_LOAD_TIMEOUT_MS);
      const done = (error) => {
        clearTimeout(timer);
        chrome.tabs.onUpdated.removeListener(onUpdated);
        chrome.tabs.onRemoved.removeListener(onRemoved);
        if (error) reject(error);
        else resolve();
      };
      const onUpdated = (id2, change) => {
        if (id2 === tabId && change.status === "complete") done();
      };
      const onRemoved = (id2) => {
        if (id2 === tabId) done(new CancelledError());
      };
      chrome.tabs.onUpdated.addListener(onUpdated);
      chrome.tabs.onRemoved.addListener(onRemoved);
      chrome.tabs.get(tabId).then(
        (tab) => {
          if (tab.status === "complete") done();
        },
        () => {
        }
      );
    });
  }
  var PRINT_OPTIONS = {
    landscape: false,
    displayHeaderFooter: false,
    printBackground: true,
    scale: 1,
    marginTop: 0,
    marginBottom: 0,
    marginLeft: 0,
    marginRight: 0,
    preferCSSPageSize: true,
    pageRanges: "1",
    transferMode: "ReturnAsBase64"
  };
  async function mergePdf(pdfPages, checkCancel) {
    const merged = await Vd.create();
    for (const bytes of pdfPages) {
      checkCancel();
      const source = await Vd.load(bytes);
      const [copied] = await merged.copyPages(source, [0]);
      merged.addPage(copied);
    }
    return merged.save();
  }
  async function exportDocument(job, { isCancelled = () => false, onProgress = () => {
  } } = {}) {
    let detached = false;
    let tabId = null;
    const target = () => ({ tabId });
    const onDetach = (source) => {
      if (source.tabId === tabId) detached = true;
    };
    const checkCancel = () => {
      if (detached || isCancelled()) throw new CancelledError();
    };
    const send = (method, params = {}) => chrome.debugger.sendCommand(target(), method, params);
    async function evaluate(fn2, ...args) {
      checkCancel();
      const expression = `(${fn2.toString()})(${args.map((arg) => JSON.stringify(arg)).join(",")})`;
      const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) {
        throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text || "Page script failed");
      }
      return result.result?.value;
    }
    async function printPage(size) {
      await send("Emulation.setEmulatedMedia", { media: "print" });
      const printed = await send("Page.printToPDF", {
        ...PRINT_OPTIONS,
        paperWidth: size.width / 96,
        paperHeight: size.height / 96
      });
      await send("Emulation.setEmulatedMedia", { media: "" });
      checkCancel();
      return base64ToBytes(printed.data);
    }
    async function waitForCount(check) {
      let info = { count: 0 };
      let last = -1;
      let stable = 0;
      const readyBy = Date.now() + READY_TIMEOUT_MS;
      while (Date.now() < readyBy) {
        info = await evaluate(check).catch(() => null) || { count: 0 };
        if (info.count > 0 && info.count === last) {
          if (++stable >= 2) break;
        } else stable = 0;
        last = info.count;
        await sleep(300);
      }
      return info;
    }
    async function failWithReason(site) {
      const page = await evaluate(failureInfo).catch(() => null) || {};
      const reason = classifyLoadFailure(page.title, page.body, page.url);
      if (site === "studocu" && reason.code === "no-pages") {
        throw new Error("Studocu did not show any pages for this document. Open it in a tab to check it loads, then try again.");
      }
      throw new Error(reason.message.replace(/Scribd/g, site === "studocu" ? "Studocu" : "Scribd"));
    }
    const ctx = { job, evaluate, send, printPage, waitForCount, failWithReason, checkCancel, onProgress };
    try {
      const tab = await chrome.tabs.create({ url: job.openUrl || job.embedUrl, active: false });
      tabId = tab.id;
      await waitForTabLoad(tabId);
      checkCancel();
      chrome.debugger.onDetach.addListener(onDetach);
      await chrome.debugger.attach(target(), "1.3");
      await send("Page.enable").catch(() => {
      });
      await send("Page.setWebLifecycleState", { state: "active" }).catch(() => {
      });
      await send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {
      });
      onProgress({ step: "Opening document" });
      return job.site === "studocu" ? await exportStudocu(ctx) : await exportScribd(ctx);
    } finally {
      chrome.debugger.onDetach.removeListener(onDetach);
      if (tabId !== null) {
        if (!detached) await chrome.debugger.detach(target()).catch(() => {
        });
        await chrome.tabs.remove(tabId).catch(() => {
        });
      }
    }
  }
  async function exportScribd({ job, evaluate, send, printPage, waitForCount, failWithReason, checkCancel, onProgress }) {
    const wantsPdf = job.formats.includes("pdf");
    const wantsContent = job.formats.includes("txt") || job.formats.includes("docx");
    const info = await waitForCount(pageInfo);
    if (!info.count || !info.hasManager) await failWithReason("scribd");
    const viewportWidth = Math.round(Math.min(1800, Math.max(800, (info.maxWidth || 900) + 80)));
    await send("Emulation.setDeviceMetricsOverride", { width: viewportWidth, height: 1400, deviceScaleFactor: 1, mobile: false });
    await sleep(400);
    await evaluate(preparePage);
    await evaluate(() => window.scrollTo(0, 0));
    const total = info.count;
    const pdfPages = [];
    const pages = [];
    onProgress({ step: "Downloading pages", page: 0, total });
    for (let start = 1; start <= total; start += BATCH_SIZE) {
      const numbers = [];
      for (let n2 = start; n2 < start + BATCH_SIZE && n2 <= total; n2++) numbers.push(n2);
      const started = await evaluate(startBatch, numbers);
      if (!started?.supported) throw new Error("This Scribd viewer is not supported. Try again later.");
      if (started.failed.length) {
        throw new Error(`Page ${started.failed[0].pageNum} could not be loaded (${started.failed[0].reason}).`);
      }
      const deadline = Date.now() + PAGE_TIMEOUT_MS;
      for (; ; ) {
        const state = await evaluate(checkBatch, numbers);
        if (state.ready.length === numbers.length && state.fonts) break;
        if (Date.now() > deadline) {
          const missing = numbers.filter((n2) => !state.ready.includes(n2));
          if (missing.length) throw new Error(`Page ${missing[0]} did not load in time. Check your connection and try again.`);
          break;
        }
        await sleep(150);
      }
      await sleep(120);
      if (wantsContent) {
        await send("Emulation.setEmulatedMedia", { media: "" });
        pages.push(...await evaluate(extractPages, numbers));
      }
      if (wantsPdf) {
        for (const pageNum of numbers) {
          const size = await evaluate(isolatePage, pageNum);
          if (!size) continue;
          pdfPages.push(await printPage(size));
          onProgress({ step: "Downloading pages", page: pageNum, total });
        }
      } else {
        onProgress({ step: "Downloading pages", page: numbers[numbers.length - 1], total });
      }
      await evaluate(releaseBatch, numbers);
      await send("HeapProfiler.collectGarbage").catch(() => {
      });
    }
    let pdf = null;
    if (wantsPdf) {
      if (!pdfPages.length) throw new Error("No pages could be printed.");
      onProgress({ step: "Building PDF" });
      pdf = await mergePdf(pdfPages, checkCancel);
    }
    return { pdf, pages, pageCount: total, totalPages: total, lockedPages: 0 };
  }
  async function exportStudocu({ job, evaluate, send, printPage, waitForCount, failWithReason, checkCancel, onProgress }) {
    const wantsPdf = job.formats.includes("pdf");
    const wantsContent = job.formats.includes("txt") || job.formats.includes("docx");
    const info = await waitForCount(studocuInfo);
    if (!info.count) await failWithReason("studocu");
    await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 1400, deviceScaleFactor: 1, mobile: false });
    await evaluate(studocuPrepare);
    const total = info.count;
    const pdfPages = [];
    const pages = [];
    let saved = 0;
    let locked = 0;
    let misses = 0;
    onProgress({ step: "Downloading pages", page: 0, total });
    for (let index = 0; index < total; index++) {
      const pageNum = index + 1;
      const deadline = Date.now() + (misses >= 2 ? STUDOCU_LOCKED_WAIT_MS : STUDOCU_PAGE_WAIT_MS);
      let state;
      for (; ; ) {
        state = await evaluate(studocuLoadPage, index);
        if (state.loaded || state.locked || !state.exists || Date.now() > deadline) break;
        await sleep(200);
      }
      if (!state.loaded) {
        locked += 1;
        misses += 1;
        onProgress({ step: "Downloading pages", page: pageNum, total });
        continue;
      }
      misses = 0;
      const size = await evaluate(studocuClonePage, index, pageNum);
      if (!size) {
        locked += 1;
        continue;
      }
      const readyBy = Date.now() + 15e3;
      while (!await evaluate(studocuCloneReady, pageNum) && Date.now() < readyBy) await sleep(150);
      await sleep(80);
      if (wantsContent) {
        await send("Emulation.setEmulatedMedia", { media: "" });
        const [page] = await evaluate(extractPages, [pageNum], "sdl-page-");
        pages.push(page);
      }
      if (wantsPdf) {
        await evaluate(studocuIsolate, pageNum);
        pdfPages.push(await printPage(size));
      }
      await evaluate(studocuRemoveClone, pageNum);
      saved += 1;
      onProgress({ step: "Downloading pages", page: pageNum, total });
    }
    if (!saved) {
      throw new Error("Studocu did not show any pages of this document to this browser. If it needs Premium, sign in to Studocu in Chrome first.");
    }
    let pdf = null;
    if (wantsPdf) {
      onProgress({ step: "Building PDF" });
      pdf = await mergePdf(pdfPages, checkCancel);
    }
    return { pdf, pages, pageCount: saved, totalPages: total, lockedPages: locked };
  }

  // Scribd-Download/engines/studocu/lib/images.js
  var CONCURRENCY = 6;
  async function fetchBytes(src) {
    const response = await fetch(src, { credentials: "omit", referrer: "https://www.scribd.com/" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return new Uint8Array(await response.arrayBuffer());
  }
  function kind(data) {
    if (data[0] === 137 && data[1] === 80) return "png";
    if (data[0] === 255 && data[1] === 216) return "jpeg";
    if (data[0] === 71 && data[1] === 73) return "gif";
    return "other";
  }
  var hasCrop = (crop) => crop && ["left", "top", "right", "bottom"].some((side) => Number(crop[side]) > 0);
  async function reencode(data, crop, type) {
    const bitmap = await createImageBitmap(new Blob([data]));
    const width = bitmap.width;
    const height = bitmap.height;
    let left = 0;
    let top = 0;
    let right = width;
    let bottom = height;
    if (hasCrop(crop)) {
      left = Math.round((Number(crop.left) || 0) * width);
      top = Math.round((Number(crop.top) || 0) * height);
      right = Math.max(width - Math.round((Number(crop.right) || 0) * width), Math.min(width, left + 1));
      bottom = Math.max(height - Math.round((Number(crop.bottom) || 0) * height), Math.min(height, top + 1));
    }
    const canvas = new OffscreenCanvas(right - left, bottom - top);
    canvas.getContext("2d").drawImage(bitmap, left, top, right - left, bottom - top, 0, 0, right - left, bottom - top);
    bitmap.close();
    const blob = await canvas.convertToBlob(
      type === "jpeg" ? { type: "image/jpeg", quality: 0.95 } : { type: "image/png" }
    );
    return new Uint8Array(await blob.arrayBuffer());
  }
  function createImageLoader() {
    const raw = /* @__PURE__ */ new Map();
    const get = (src) => {
      if (!raw.has(src)) raw.set(src, fetchBytes(src));
      return raw.get(src);
    };
    async function loadImage(src, crop) {
      const data = await get(src);
      const type = kind(data);
      if (!hasCrop(crop) && type !== "other") return { data, crop: null };
      try {
        return { data: await reencode(data, crop, type), crop: null };
      } catch {
        return { data, crop };
      }
    }
    loadImage.preload = async (sources) => {
      const queue = [...new Set(sources.filter(Boolean))];
      const workers = Array.from({ length: CONCURRENCY }, async () => {
        while (queue.length) {
          const src = queue.shift();
          await get(src).catch(() => {
          });
        }
      });
      await Promise.all(workers);
    };
    return loadImage;
  }

  // Scribd-Download/engines/studocu/lib/store.js
  var DB_NAME = "scribd-downloader";
  var STORE = "blobs";
  var opening = null;
  function open() {
    if (!opening) {
      opening = new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = () => request.result.createObjectStore(STORE);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => {
          opening = null;
          reject(request.error);
        };
      });
    }
    return opening;
  }
  async function run(mode, action) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = action(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request?.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  }
  var putBlob = (key, blob) => run("readwrite", (store) => store.put(blob, key));
  var clearBlobs = () => run("readwrite", (store) => store.clear());

  // Scribd-Download/engines/studocu/lib/url.js
  var SUPPORTED_FORMATS = ["pdf", "docx", "txt"];
  var DOCUMENT_PATH = /^\/(?:mobile\/)?(?:document|doc|presentation|embeds|fullscreen|read-document)\/(\d+)(?:\/([^/?#]*))?/i;
  function isScribdHost(hostname) {
    const host = String(hostname || "").toLowerCase().replace(/\.$/, "");
    return host === "scribd.com" || host.endsWith(".scribd.com");
  }
  var STUDOCU_DOMAINS = ["studocu.com", "studocu.vn", "studocu.id"];
  function isStudocuHost(hostname) {
    const host = String(hostname || "").toLowerCase().replace(/\.$/, "");
    return STUDOCU_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));
  }
  var STUDOCU_PATH = /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/|row\/)?(?:document|documento|dokument|tai-lieu|dokumen)\/(?:[^/]+\/)*?([^/]+)\/(\d+)\/?$/i;
  function toUrl(link, isHost = isScribdHost) {
    let text = String(link ?? "").trim();
    if (!text) return null;
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) text = `https://${text}`;
    try {
      const url = new URL(text);
      if (url.protocol !== "http:" && url.protocol !== "https:") return null;
      if (!isHost(url.hostname)) return null;
      return url;
    } catch {
      return null;
    }
  }
  function decode(part) {
    try {
      return decodeURIComponent(part);
    } catch {
      return part;
    }
  }
  function parseScribdUrl(link) {
    const url = toUrl(link);
    if (!url) return null;
    const match = url.pathname.match(DOCUMENT_PATH);
    if (!match) return null;
    const docId = match[1];
    let slug = decode(match[2] || "");
    if (slug.toLowerCase() === "content") slug = "";
    const kind2 = /presentation/i.test(url.pathname) ? "presentation" : "document";
    const secretPassword = url.searchParams.get("secret_password") || null;
    let embedUrl = `https://www.scribd.com/embeds/${docId}/content`;
    if (secretPassword) embedUrl += `?secret_password=${encodeURIComponent(secretPassword)}`;
    return { site: "scribd", key: docId, docId, slug, kind: kind2, secretPassword, embedUrl, openUrl: embedUrl };
  }
  function parseStudocuUrl(link) {
    const url = toUrl(link, isStudocuHost);
    if (!url) return null;
    const match = url.pathname.match(STUDOCU_PATH);
    if (!match) return null;
    const docId = match[2];
    return {
      site: "studocu",
      key: `studocu:${docId}`,
      docId,
      slug: decode(match[1]),
      kind: "document",
      secretPassword: null,
      openUrl: `https://${url.hostname.toLowerCase()}${url.pathname}`
    };
  }
  function parseDocumentUrl(link) {
    return parseScribdUrl(link) || parseStudocuUrl(link);
  }
  function redactUrl(url) {
    return String(url ?? "").replace(/(secret_password=)[^&#]*/g, "$1REDACTED");
  }
  function sanitizeFilename(name, fallback = "scribd_document") {
    const cleaned = String(name ?? "").replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").trim().replace(/^\.+|\.+$/g, "").trim();
    return cleaned || fallback;
  }
  function baseNameFromUrl(link) {
    const info = parseDocumentUrl(link);
    if (info) return sanitizeFilename(info.slug || info.docId);
    const path = String(link ?? "").split(/[?#]/)[0].replace(/\/+$/, "");
    return sanitizeFilename(decode(path.split("/").pop() || ""));
  }
  function normalizeFormats(formats) {
    const wanted = new Set((Array.isArray(formats) ? formats : []).map((format) => String(format).toLowerCase()));
    const chosen = SUPPORTED_FORMATS.filter((format) => wanted.has(format));
    return chosen.length ? chosen : ["pdf"];
  }
  function planDownloads(urls, reserved = {}) {
    const seenIds = new Set(reserved.ids || []);
    const usedNames = new Set([...reserved.names || []].map((name) => String(name).toLowerCase()));
    const jobs2 = [];
    const invalid = [];
    const duplicates = [];
    for (const url of urls || []) {
      const info = parseDocumentUrl(url);
      if (!info) {
        invalid.push(url);
        continue;
      }
      if (seenIds.has(info.key)) {
        duplicates.push(url);
        continue;
      }
      seenIds.add(info.key);
      let baseName = baseNameFromUrl(url);
      if (usedNames.has(baseName.toLowerCase())) baseName = `${baseName}-${info.docId}`;
      usedNames.add(baseName.toLowerCase());
      jobs2.push({ url, info, baseName });
    }
    return { jobs: jobs2, invalid, duplicates };
  }

  // Scribd-Download/engines/studocu/background.js
  var OFFSCREEN_URL = "engines/studocu/offscreen.html";
  var MIME = {
    pdf: "application/pdf",
    txt: "text/plain;charset=utf-8",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  };
  var ACTIVE = /* @__PURE__ */ new Set(["queued", "running"]);
  var jobs = [];
  var running = false;
  var loaded = null;
  var cancelled = /* @__PURE__ */ new Set();
  function load() {
    if (!loaded) {
      loaded = (async () => {
        const stored = await chrome.storage.session.get("jobs");
        jobs = stored.jobs || [];
        for (const job of jobs) {
          if (job.status === "running") {
            job.status = "error";
            job.error = "The download was interrupted. Try again.";
          }
        }
        await clearBlobs().catch(() => {
        });
        await save();
      })();
    }
    return loaded;
  }
  async function save() {
    await chrome.storage.session.set({ jobs });
    updateBadge();
  }
  function updateBadge() {
    const active = jobs.filter((job) => ACTIVE.has(job.status));
    const current = jobs.find((job) => job.status === "running");
    let text = "";
    if (current && current.total) text = `${Math.floor(100 * current.page / current.total)}%`;
    else if (active.length) text = String(active.length);
    chrome.action.setBadgeText({ text });
    chrome.action.setBadgeBackgroundColor({ color: "#C96442" });
    chrome.action.setBadgeTextColor?.({ color: "#FFFFFF" });
  }
  function notifyTab(job) {
    if (job.sourceTabId === void 0 || job.sourceTabId === null) return;
    const { id: id2, status, page, total, error, step } = job;
    chrome.tabs.sendMessage(job.sourceTabId, { type: "job-update", job: { id: id2, status, page, total, error, step } }).catch(() => {
    });
  }
  var lastSave = 0;
  async function update(job, changes, { force = false } = {}) {
    Object.assign(job, changes);
    if (force || Date.now() - lastSave > 200) {
      lastSave = Date.now();
      await save();
      notifyTab(job);
    }
  }
  async function ensureOffscreen() {
    const url = chrome.runtime.getURL(OFFSCREEN_URL);
    if (chrome.runtime.getContexts) {
      const contexts = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"], documentUrls: [url] });
      if (contexts.length) return;
    } else if (await chrome.offscreen.hasDocument()) return;
    await chrome.offscreen.createDocument({
      url: OFFSCREEN_URL,
      reasons: ["BLOBS"],
      justification: "Create a blob URL so the finished document can be saved to Downloads."
    });
  }
  function waitForDownload(downloadId) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => finish(resolve), 12e4);
      const finish = (settle, value) => {
        clearTimeout(timeout);
        chrome.downloads.onChanged.removeListener(listener);
        settle(value);
      };
      const listener = (delta) => {
        if (delta.id !== downloadId || !delta.state) return;
        if (delta.state.current === "complete") finish(resolve);
        if (delta.state.current === "interrupted") {
          finish(reject, new Error(`Chrome could not save the file (${delta.error?.current || "interrupted"}).`));
        }
      };
      chrome.downloads.onChanged.addListener(listener);
    });
  }
  async function saveFile(bytes, filename, mime) {
    const key = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    await putBlob(key, new Blob([bytes], { type: mime }));
    await ensureOffscreen();
    try {
      const created = await chrome.runtime.sendMessage({ target: "offscreen", type: "create-url", key });
      if (!created?.url) throw new Error(created?.error || "Could not prepare the file.");
      const downloadId = await chrome.downloads.download({
        url: created.url,
        filename,
        conflictAction: "uniquify",
        saveAs: false
      });
      await waitForDownload(downloadId);
      return downloadId;
    } finally {
      await chrome.runtime.sendMessage({ target: "offscreen", type: "release-url", key }).catch(() => {
      });
    }
  }
  async function runJob(job) {
    await update(job, { status: "running", step: "Opening document", page: 0, total: 0, error: "" }, { force: true });
    const result = await exportDocument(job, {
      isCancelled: () => cancelled.has(job.id),
      onProgress: (progress) => {
        update(job, progress);
      }
    });
    const files = [];
    if (result.pdf) {
      await update(job, { step: "Saving PDF" }, { force: true });
      files.push({ format: "pdf", downloadId: await saveFile(result.pdf, `${job.name}.pdf`, MIME.pdf) });
    }
    if (job.formats.includes("txt")) {
      await update(job, { step: "Saving text" }, { force: true });
      const text = new TextEncoder().encode(renderText(result.pages));
      files.push({ format: "txt", downloadId: await saveFile(text, `${job.name}.txt`, MIME.txt) });
    }
    const notes = [];
    if (result.lockedPages) {
      notes.push(
        `${result.lockedPages} of ${result.totalPages} pages are locked on Studocu (Premium) and were not saved`
      );
    }
    if (job.formats.includes("docx")) {
      await update(job, { step: "Building Word file" }, { force: true });
      const loadImage = createImageLoader();
      await loadImage.preload(result.pages.flatMap((page) => page.images.map((image) => image.src)));
      const { bytes, failedImages } = await buildDocx(result.pages, { loadImage });
      if (failedImages) notes.push(`${failedImages} image${failedImages === 1 ? "" : "s"} could not be added to the Word file`);
      await update(job, { step: "Saving Word file" }, { force: true });
      files.push({ format: "docx", downloadId: await saveFile(bytes, `${job.name}.docx`, MIME.docx) });
    }
    await update(
      job,
      { status: "done", step: "", page: result.pageCount, total: result.pageCount, files, warning: notes.join(". ") },
      { force: true }
    );
  }
  async function pump() {
    if (running) return;
    running = true;
    try {
      for (; ; ) {
        const job = jobs.find((candidate) => candidate.status === "queued");
        if (!job) break;
        try {
          await runJob(job);
        } catch (error) {
          const wasCancelled = error instanceof CancelledError || cancelled.has(job.id);
          await update(
            job,
            wasCancelled ? { status: "cancelled", step: "", error: "" } : { status: "error", step: "", error: String(error?.message || error) },
            { force: true }
          );
        }
        cancelled.delete(job.id);
      }
    } finally {
      running = false;
      const ownUrl = chrome.runtime.getURL(OFFSCREEN_URL);
      if (chrome.runtime.getContexts) {
        const own = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"], documentUrls: [ownUrl] });
        if (own.length) await chrome.offscreen.closeDocument().catch(() => {
        });
      }
    }
  }
  async function enqueue(urls, formats, sourceTabId) {
    const active = jobs.filter((job) => ACTIVE.has(job.status));
    const plan = planDownloads(urls, {
      ids: new Set(active.map((job) => job.docId)),
      names: new Set(active.map((job) => job.name))
    });
    const chosen = normalizeFormats(formats);
    for (const item of plan.jobs) {
      jobs.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        docId: item.info.key,
        site: item.info.site,
        name: item.baseName,
        title: item.info.slug ? item.info.slug.replace(/[-_]+/g, " ").trim() : `Document ${item.info.docId}`,
        displayUrl: redactUrl(item.url.trim()),
        openUrl: item.info.openUrl,
        formats: chosen,
        status: "queued",
        step: "",
        page: 0,
        total: 0,
        error: "",
        warning: "",
        files: [],
        sourceTabId: sourceTabId ?? null
      });
    }
    while (jobs.length > 50) {
      const index = jobs.findIndex((job) => !ACTIVE.has(job.status));
      if (index < 0) break;
      jobs.splice(index, 1);
    }
    await save();
    pump();
    return { added: plan.jobs.length, invalid: plan.invalid.map(redactUrl), duplicates: plan.duplicates.length };
  }
  async function handle(message, sender) {
    await load();
    switch (message.type) {
      case "enqueue": {
        let formats = message.formats;
        if (!formats) formats = (await chrome.storage.local.get("formats")).formats;
        return enqueue(message.urls || [], formats, message.fromPage ? sender.tab?.id : null);
      }
      case "cancel": {
        const job = jobs.find((candidate) => candidate.id === message.id);
        if (job?.status === "running") cancelled.add(job.id);
        else if (job?.status === "queued") Object.assign(job, { status: "cancelled" });
        await save();
        return { ok: true };
      }
      case "retry": {
        const job = jobs.find((candidate) => candidate.id === message.id);
        if (job && !ACTIVE.has(job.status)) {
          Object.assign(job, { status: "queued", error: "", warning: "", page: 0, total: 0, files: [] });
          await save();
          pump();
        }
        return { ok: true };
      }
      case "remove":
        jobs = jobs.filter((job) => job.id !== message.id || ACTIVE.has(job.status));
        await save();
        return { ok: true };
      case "clear-finished":
        jobs = jobs.filter((job) => ACTIVE.has(job.status));
        await save();
        return { ok: true };
      default:
        return void 0;
    }
  }
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || message.target && message.target !== "studocu") return false;
    if (!["enqueue", "cancel", "retry", "remove", "clear-finished"].includes(message.type)) return false;
    handle(message, sender).then((response) => sendResponse(response)).catch((error) => sendResponse({ error: String(error?.message || error) }));
    return true;
  });
  chrome.runtime.onStartup.addListener(() => load());
  chrome.runtime.onInstalled.addListener(() => load().then(pump));
  load().then(pump);
})();
/*! *****************************************************************************
Copyright (c) Microsoft Corporation. All rights reserved.
Licensed under the Apache License, Version 2.0 (the "License"); you may not use
this file except in compliance with the License. You may obtain a copy of the
License at http://www.apache.org/licenses/LICENSE-2.0

THIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
KIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED
WARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,
MERCHANTABLITY OR NON-INFRINGEMENT.

See the Apache Version 2.0 License for specific language governing permissions
and limitations under the License.
***************************************************************************** */
