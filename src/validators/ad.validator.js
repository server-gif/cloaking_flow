import { invalid } from "../utils/HttpError.js";
import { flag, identifier, text } from "./common.js";

const isSize = (size) =>
  Array.isArray(size) &&
  size.length === 2 &&
  size.every((n) => Number.isInteger(n) && n > 0 && n <= 4000);

export function parseAd(body, current) {
  const slotKey = identifier(body, "slot_key", 40);
  const path = text(body, "ad_unit_path", 200);
  if (!/^\/\d+(,\d+)?(\/[\w.-]+)+$/.test(path))
    throw invalid("ad_unit_path", "Format: /1234567/unit_name");
  const { sizes } = body;
  if (!Array.isArray(sizes) || !sizes.length || !sizes.every(isSize))
    throw invalid("sizes", "Example: 300x250, 336x280");
  return {
    slot_key: slotKey,
    site_id: body.site_id ? Number(body.site_id) : null,
    ad_unit_path: path,
    sizes,
    is_active: flag(body.is_active, current.is_active),
  };
}
