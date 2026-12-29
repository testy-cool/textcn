// JSON Schema builders and a validator for the subset they use.
import { isNumber } from './number.js';

export const str = { type: 'string' };
export const text = { type: ['string', 'number'] };
export const num = { type: 'number' };
export const pos = { type: 'number', minimum: 0 };
export const whole = { type: 'number', minimum: 0, multipleOf: 1 };
export const unit = { type: 'number', minimum: 0, maximum: 1 };
export const bool = { type: 'boolean' };
export const cell = { type: ['string', 'number', 'boolean'] };
export const oneOf = (...values) => ({ enum: values });
export const list = (items, minItems = 1) => ({ type: 'array', items, minItems });
export const obj = (required, optional = {}) => ({
  type: 'object',
  properties: { ...required, ...optional },
  required: Object.keys(required),
  additionalProperties: false,
});
export const either = (...anyOf) => ({ anyOf });
export const visualOnly = (schema) => ({ ...schema, description: 'Accepted from MDXCN. Has no effect in text.' });

const kind = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : isNumber(v) ? 'number' : typeof v);
const article = (t) => (/^[aeiou]/.test(t) ? `an ${t}` : `a ${t}`);

/** Return the first problem as a sentence, or null when the value is valid. */
export function check(schema, value, path, root = schema) {
  if (schema.$ref) return check(root.$defs[schema.$ref.split('/').pop()], value, path, root);
  if (schema.anyOf) {
    const errors = schema.anyOf.map((s) => check(s, value, path, root));
    if (errors.includes(null)) return null;
    return errors.find((e) => !e.startsWith(`${path} must be`)) ?? errors.join(', or ');
  }
  if (schema.enum) {
    return schema.enum.includes(value) ? null : `${path} must be one of: ${schema.enum.join(', ')}`;
  }
  const types = [schema.type].flat();
  if (!types.includes(kind(value))) return `${path} must be ${types.map(article).join(' or ')}`;
  if (isNumber(value)) {
    if (!Number.isFinite(Number(value))) return `${path} must be a finite number`;
    if (value < schema.minimum) return `${path} must be at least ${schema.minimum}`;
    if (value > schema.maximum) return `${path} must be at most ${schema.maximum}`;
    if (schema.multipleOf && !Number.isInteger(Number(value))) return `${path} must be a whole number`;
  }
  if (Array.isArray(value)) {
    if (value.length < schema.minItems) return `${path} needs at least ${schema.minItems} item(s)`;
    for (let i = 0; schema.items && i < value.length; i++) {
      const error = check(schema.items, value[i], `${path}[${i}]`, root);
      if (error) return error;
    }
  } else if (kind(value) === 'object' && schema.properties) {
    for (const key of schema.required) if (!Object.hasOwn(value, key)) return `${path}.${key} is missing`;
    for (const [key, v] of Object.entries(value)) {
      if (!Object.hasOwn(schema.properties, key)) {
        return `${path}.${key} is not a known field. Known: ${Object.keys(schema.properties).join(', ')}`;
      }
      const error = check(schema.properties[key], v, `${path}.${key}`, root);
      if (error) return error;
    }
  }
  return null;
}
