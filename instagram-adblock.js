// Instagram 去广告脚本（Loon http-response）
// 递归过滤 JSON 响应中带广告标记的数组元素：信息流 / Reels / Stories / Explore
// 广告标记：ad_id、injected（Sponsored 注入位）、is_ad、ad_metadata、sponsored_label
(function () {
  var body = $response.body;
  if (!body) { $done({}); return; }
  var obj;
  try { obj = JSON.parse(body); } catch (e) { $done({}); return; }

  function isAd(node) {
    if (!node || typeof node !== "object" || Array.isArray(node)) return false;
    if (node.ad_id) return true;
    if (node.is_ad === true) return true;
    if (node.ad_metadata) return true;
    if (node.injected && (node.injected.label || node.injected.ad_id)) return true;
    // feed_items 结构: { media_or_ad: { ad_id / injected ... } }
    var m = node.media_or_ad;
    if (m && (m.ad_id || m.injected || m.is_ad === true)) return true;
    // stories/reels 注入广告
    if (node.story && node.story.ad_id) return true;
    if (node.clips_metadata && node.clips_metadata.is_ad === true) return true;
    return false;
  }

  var removed = 0;
  function walk(node) {
    if (Array.isArray(node)) {
      var out = [];
      for (var i = 0; i < node.length; i++) {
        if (isAd(node[i])) { removed++; continue; }
        out.push(walk(node[i]));
      }
      return out;
    }
    if (node && typeof node === "object") {
      for (var k in node) {
        if (Object.prototype.hasOwnProperty.call(node, k)) node[k] = walk(node[k]);
      }
      return node;
    }
    return node;
  }

  var cleaned = walk(obj);
  if (removed > 0) {
    console.log("[IG-AdBlock] removed " + removed + " ad item(s): " + $request.url);
    $done({ body: JSON.stringify(cleaned) });
  } else {
    $done({});
  }
})();
