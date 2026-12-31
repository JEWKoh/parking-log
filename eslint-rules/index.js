// Local ESLint plugin "parking-log". The rules enforce the module borders, the SQL rules and
// the limits on dependencies (Expo packages for photos live in one adapter file). Each rule has a test in tests/lint/rules.test.ts.
const path = require('node:path');

/** Path of the linted file relative to src, with forward slashes, or null outside src. */
function relativeToSrc(context) {
  const srcRoot = path.join(context.cwd, 'src');
  const relative = path.relative(srcRoot, context.filename);
  if (relative.startsWith('..') || path.isAbsolute(relative)) return null;
  return relative.split(path.sep).join('/');
}

/** Import path resolved to a path relative to src, or null for a package. */
function resolveToSrc(source, importerRelative) {
  if (source.startsWith('@/')) return source.slice(2);
  if (source.startsWith('.')) {
    const joined = path.posix.normalize(path.posix.join(path.posix.dirname(importerRelative), source));
    return joined.startsWith('..') ? null : joined;
  }
  return null;
}

/** Calls handler(node, source) for every static import, re-export and dynamic import. */
function onEverySource(handler) {
  const visit = (node) => {
    if (node.source && typeof node.source.value === 'string') handler(node, node.source.value);
  };
  return {
    ImportDeclaration: visit,
    ExportNamedDeclaration: visit,
    ExportAllDeclaration: visit,
    ImportExpression(node) {
      if (node.source.type === 'Literal' && typeof node.source.value === 'string') {
        handler(node, node.source.value);
      }
    },
  };
}

const moduleBorders = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      internal: 'Import {{target}} through its index. Only the module itself may use its internal files.',
    },
  },
  create(context) {
    const importer = relativeToSrc(context);
    if (importer === null) return {};
    const importerModule = importer.startsWith('features/') ? importer.split('/')[1] : null;
    return onEverySource((node, source) => {
      const resolved = resolveToSrc(source, importer);
      if (resolved === null) return;
      const parts = resolved.split('/');
      if (parts[0] !== 'features' || parts.length < 3) return;
      if (parts.length === 3 && parts[2] === 'index') return;
      if (parts[1] === importerModule) return;
      context.report({ node, messageId: 'internal', data: { target: `features/${parts[1]}` } });
    });
  },
};

const PLATFORM_IMPORT = /^(expo($|[-/])|react-native($|[-/])|@expo\/)/;

/** The one file of the photos module that may import Expo and React Native packages (NF-ARC-03). */
const PHOTO_ADAPTER = 'features/photos/adapters.ts';

const featuresArePure = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      platform: 'Services, rules and repositories must not import {{source}}. Keep Expo and screens out of src/features.',
    },
  },
  create(context) {
    const importer = relativeToSrc(context);
    if (importer === null || !importer.startsWith('features/') || importer === PHOTO_ADAPTER) return {};
    return onEverySource((node, source) => {
      const resolved = resolveToSrc(source, importer);
      const toScreen = resolved !== null && /^(app|screens)(\/|$)/.test(resolved);
      if (PLATFORM_IMPORT.test(source) || toScreen) {
        context.report({ node, messageId: 'platform', data: { source } });
      }
    });
  },
};

const sqliteOnlyInDb = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { sqlite: 'expo-sqlite may only be imported in src/shared/db. Use the Database interface.' },
  },
  create(context) {
    const importer = relativeToSrc(context);
    if (importer === null || importer.startsWith('shared/db/')) return {};
    return onEverySource((node, source) => {
      if (source === 'expo-sqlite' || source.startsWith('expo-sqlite/')) {
        context.report({ node, messageId: 'sqlite' });
      }
    });
  },
};

const PHOTO_PACKAGES = /^(expo-media-library|expo-image-picker|expo-image-manipulator|expo-file-system)($|\/)/;
const MEDIA_LIBRARY_SOURCE = 'expo-media-library/legacy';
/** The only media library functions the app may import: save one photo, and the write-only permission calls. */
const MEDIA_LIBRARY_ALLOWED = new Set(['saveToLibraryAsync', 'requestPermissionsAsync', 'getPermissionsAsync']);

const photoPackages = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      adapter:
        '{{source}} may only be imported in src/features/photos/adapters.ts. Use the photo ports instead.',
      legacy: 'Import the media library from expo-media-library/legacy, with named imports only.',
      function:
        'Only saveToLibraryAsync, requestPermissionsAsync and getPermissionsAsync may be imported from the media library. The app never deletes, edits, lists or reads the gallery.',
    },
  },
  create(context) {
    const importer = relativeToSrc(context);
    if (importer === null) return {};
    const inAdapter = importer === PHOTO_ADAPTER;
    const checkSource = (node, source) => {
      if (!PHOTO_PACKAGES.test(source)) return;
      if (!inAdapter) {
        context.report({ node, messageId: 'adapter', data: { source } });
        return;
      }
      if (!source.startsWith('expo-media-library')) return;
      const namedImport = node.type === 'ImportDeclaration' && node.importKind !== 'type';
      if (source !== MEDIA_LIBRARY_SOURCE || !namedImport) {
        context.report({ node, messageId: 'legacy' });
        return;
      }
      for (const specifier of node.specifiers) {
        if (specifier.type !== 'ImportSpecifier') {
          context.report({ node: specifier, messageId: 'legacy' });
        } else if (!MEDIA_LIBRARY_ALLOWED.has(specifier.imported.name ?? specifier.imported.value)) {
          context.report({ node: specifier, messageId: 'function' });
        }
      }
    };
    return onEverySource(checkSource);
  },
};

/**
 * The trends module only reads (NF-ARC-04): it imports no other feature module, not even its
 * index or its types, so it cannot reach a write repository. It may use src/shared.
 */
const trendsStayReadOnly = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      feature: 'The trends module may not import features/{{target}}. It reads through ParkingReader and MemoryReader only.',
    },
  },
  create(context) {
    const importer = relativeToSrc(context);
    if (importer === null || !importer.startsWith('features/trends/')) return {};
    return onEverySource((node, source) => {
      const resolved = resolveToSrc(source, importer);
      if (resolved === null) return;
      const parts = resolved.split('/');
      if (parts[0] !== 'features' || parts.length < 2 || parts[1] === 'trends') return;
      context.report({ node, messageId: 'feature', data: { target: parts[1] } });
    });
  },
};

const SQL_METHODS = new Set(['run', 'getAll', 'getFirst', 'execBatch']);

function isConstantText(node) {
  if (!node) return false;
  if (node.type === 'Literal') return typeof node.value === 'string';
  return node.type === 'TemplateLiteral' && node.expressions.length === 0;
}

const constantSql = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      dynamic: 'SQL must be a constant string. Pass values as bound parameters.',
      batch: 'execBatch runs raw scripts. It is only for src/shared/db.',
    },
  },
  create(context) {
    const importer = relativeToSrc(context);
    if (importer === null) return {};
    const inDb = importer.startsWith('shared/db/');

    function isConstantReference(node) {
      if (node.type !== 'Identifier') return false;
      let scope = context.sourceCode.getScope(node);
      while (scope) {
        const variable = scope.set.get(node.name);
        if (variable) {
          const definition = variable.defs[0];
          return (
            definition !== undefined &&
            definition.node.type === 'VariableDeclarator' &&
            definition.parent.kind === 'const' &&
            isConstantText(definition.node.init)
          );
        }
        scope = scope.upper;
      }
      return false;
    }

    return {
      CallExpression(node) {
        const callee = node.callee;
        if (callee.type !== 'MemberExpression' || callee.computed) return;
        if (callee.property.type !== 'Identifier' || !SQL_METHODS.has(callee.property.name)) return;
        const first = node.arguments[0];
        if (!first) return;
        if (callee.property.name === 'execBatch') {
          if (!inDb) context.report({ node, messageId: 'batch' });
          return;
        }
        if (!isConstantText(first) && !isConstantReference(first)) {
          context.report({ node: first, messageId: 'dynamic' });
        }
      },
    };
  },
};

module.exports = {
  meta: { name: 'eslint-plugin-parking-log' },
  rules: {
    'module-borders': moduleBorders,
    'features-are-pure': featuresArePure,
    'sqlite-only-in-db': sqliteOnlyInDb,
    'photo-packages': photoPackages,
    'constant-sql': constantSql,
    'trends-stay-read-only': trendsStayReadOnly,
  },
};
