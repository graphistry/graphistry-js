var GraphistryModule = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __objRest = (source, exclude) => {
    var target = {};
    for (var prop in source)
      if (__hasOwnProp.call(source, prop) && exclude.indexOf(prop) < 0)
        target[prop] = source[prop];
    if (source != null && __getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(source)) {
        if (exclude.indexOf(prop) < 0 && __propIsEnum.call(source, prop))
          target[prop] = source[prop];
      }
    return target;
  };
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from2, except, desc) => {
    if (from2 && typeof from2 === "object" || typeof from2 === "function") {
      for (let key of __getOwnPropNames(from2))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from2[key], enumerable: !(desc = __getOwnPropDesc(from2, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target, mod));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // ../../node_modules/shallowequal/index.js
  var require_shallowequal = __commonJS({
    "../../node_modules/shallowequal/index.js"(exports, module) {
      module.exports = function shallowEqual2(objA, objB, compare, compareContext) {
        var ret = compare ? compare.call(compareContext, objA, objB) : void 0;
        if (ret !== void 0) {
          return !!ret;
        }
        if (objA === objB) {
          return true;
        }
        if (typeof objA !== "object" || !objA || typeof objB !== "object" || !objB) {
          return false;
        }
        var keysA = Object.keys(objA);
        var keysB = Object.keys(objB);
        if (keysA.length !== keysB.length) {
          return false;
        }
        var bHasOwnProperty = Object.prototype.hasOwnProperty.bind(objB);
        for (var idx = 0; idx < keysA.length; idx++) {
          var key = keysA[idx];
          if (!bHasOwnProperty(key)) {
            return false;
          }
          var valueA = objA[key];
          var valueB = objB[key];
          ret = compare ? compare.call(compareContext, valueA, valueB, key) : void 0;
          if (ret === false || ret === void 0 && valueA !== valueB) {
            return false;
          }
        }
        return true;
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_global.js
  var require_global = __commonJS({
    "../../node_modules/core-js/library/modules/_global.js"(exports, module) {
      var global2 = module.exports = typeof window != "undefined" && window.Math == Math ? window : typeof self != "undefined" && self.Math == Math ? self : Function("return this")();
      if (typeof __g == "number")
        __g = global2;
    }
  });

  // ../../node_modules/core-js/library/modules/_core.js
  var require_core = __commonJS({
    "../../node_modules/core-js/library/modules/_core.js"(exports, module) {
      var core = module.exports = { version: "2.6.12" };
      if (typeof __e == "number")
        __e = core;
    }
  });

  // ../../node_modules/core-js/library/modules/_a-function.js
  var require_a_function = __commonJS({
    "../../node_modules/core-js/library/modules/_a-function.js"(exports, module) {
      module.exports = function(it) {
        if (typeof it != "function")
          throw TypeError(it + " is not a function!");
        return it;
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_ctx.js
  var require_ctx = __commonJS({
    "../../node_modules/core-js/library/modules/_ctx.js"(exports, module) {
      var aFunction = require_a_function();
      module.exports = function(fn, that, length) {
        aFunction(fn);
        if (that === void 0)
          return fn;
        switch (length) {
          case 1:
            return function(a) {
              return fn.call(that, a);
            };
          case 2:
            return function(a, b) {
              return fn.call(that, a, b);
            };
          case 3:
            return function(a, b, c) {
              return fn.call(that, a, b, c);
            };
        }
        return function() {
          return fn.apply(that, arguments);
        };
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_is-object.js
  var require_is_object = __commonJS({
    "../../node_modules/core-js/library/modules/_is-object.js"(exports, module) {
      module.exports = function(it) {
        return typeof it === "object" ? it !== null : typeof it === "function";
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_an-object.js
  var require_an_object = __commonJS({
    "../../node_modules/core-js/library/modules/_an-object.js"(exports, module) {
      var isObject = require_is_object();
      module.exports = function(it) {
        if (!isObject(it))
          throw TypeError(it + " is not an object!");
        return it;
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_fails.js
  var require_fails = __commonJS({
    "../../node_modules/core-js/library/modules/_fails.js"(exports, module) {
      module.exports = function(exec) {
        try {
          return !!exec();
        } catch (e) {
          return true;
        }
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_descriptors.js
  var require_descriptors = __commonJS({
    "../../node_modules/core-js/library/modules/_descriptors.js"(exports, module) {
      module.exports = !require_fails()(function() {
        return Object.defineProperty({}, "a", { get: function() {
          return 7;
        } }).a != 7;
      });
    }
  });

  // ../../node_modules/core-js/library/modules/_dom-create.js
  var require_dom_create = __commonJS({
    "../../node_modules/core-js/library/modules/_dom-create.js"(exports, module) {
      var isObject = require_is_object();
      var document2 = require_global().document;
      var is = isObject(document2) && isObject(document2.createElement);
      module.exports = function(it) {
        return is ? document2.createElement(it) : {};
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_ie8-dom-define.js
  var require_ie8_dom_define = __commonJS({
    "../../node_modules/core-js/library/modules/_ie8-dom-define.js"(exports, module) {
      module.exports = !require_descriptors() && !require_fails()(function() {
        return Object.defineProperty(require_dom_create()("div"), "a", { get: function() {
          return 7;
        } }).a != 7;
      });
    }
  });

  // ../../node_modules/core-js/library/modules/_to-primitive.js
  var require_to_primitive = __commonJS({
    "../../node_modules/core-js/library/modules/_to-primitive.js"(exports, module) {
      var isObject = require_is_object();
      module.exports = function(it, S) {
        if (!isObject(it))
          return it;
        var fn, val;
        if (S && typeof (fn = it.toString) == "function" && !isObject(val = fn.call(it)))
          return val;
        if (typeof (fn = it.valueOf) == "function" && !isObject(val = fn.call(it)))
          return val;
        if (!S && typeof (fn = it.toString) == "function" && !isObject(val = fn.call(it)))
          return val;
        throw TypeError("Can't convert object to primitive value");
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_object-dp.js
  var require_object_dp = __commonJS({
    "../../node_modules/core-js/library/modules/_object-dp.js"(exports) {
      var anObject = require_an_object();
      var IE8_DOM_DEFINE = require_ie8_dom_define();
      var toPrimitive = require_to_primitive();
      var dP = Object.defineProperty;
      exports.f = require_descriptors() ? Object.defineProperty : function defineProperty(O, P, Attributes) {
        anObject(O);
        P = toPrimitive(P, true);
        anObject(Attributes);
        if (IE8_DOM_DEFINE)
          try {
            return dP(O, P, Attributes);
          } catch (e) {
          }
        if ("get" in Attributes || "set" in Attributes)
          throw TypeError("Accessors not supported!");
        if ("value" in Attributes)
          O[P] = Attributes.value;
        return O;
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_property-desc.js
  var require_property_desc = __commonJS({
    "../../node_modules/core-js/library/modules/_property-desc.js"(exports, module) {
      module.exports = function(bitmap, value) {
        return {
          enumerable: !(bitmap & 1),
          configurable: !(bitmap & 2),
          writable: !(bitmap & 4),
          value
        };
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_hide.js
  var require_hide = __commonJS({
    "../../node_modules/core-js/library/modules/_hide.js"(exports, module) {
      var dP = require_object_dp();
      var createDesc = require_property_desc();
      module.exports = require_descriptors() ? function(object, key, value) {
        return dP.f(object, key, createDesc(1, value));
      } : function(object, key, value) {
        object[key] = value;
        return object;
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_has.js
  var require_has = __commonJS({
    "../../node_modules/core-js/library/modules/_has.js"(exports, module) {
      var hasOwnProperty = {}.hasOwnProperty;
      module.exports = function(it, key) {
        return hasOwnProperty.call(it, key);
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_export.js
  var require_export = __commonJS({
    "../../node_modules/core-js/library/modules/_export.js"(exports, module) {
      var global2 = require_global();
      var core = require_core();
      var ctx = require_ctx();
      var hide = require_hide();
      var has = require_has();
      var PROTOTYPE = "prototype";
      var $export = function(type, name, source) {
        var IS_FORCED = type & $export.F;
        var IS_GLOBAL = type & $export.G;
        var IS_STATIC = type & $export.S;
        var IS_PROTO = type & $export.P;
        var IS_BIND = type & $export.B;
        var IS_WRAP = type & $export.W;
        var exports2 = IS_GLOBAL ? core : core[name] || (core[name] = {});
        var expProto = exports2[PROTOTYPE];
        var target = IS_GLOBAL ? global2 : IS_STATIC ? global2[name] : (global2[name] || {})[PROTOTYPE];
        var key, own, out;
        if (IS_GLOBAL)
          source = name;
        for (key in source) {
          own = !IS_FORCED && target && target[key] !== void 0;
          if (own && has(exports2, key))
            continue;
          out = own ? target[key] : source[key];
          exports2[key] = IS_GLOBAL && typeof target[key] != "function" ? source[key] : IS_BIND && own ? ctx(out, global2) : IS_WRAP && target[key] == out ? function(C) {
            var F = function(a, b, c) {
              if (this instanceof C) {
                switch (arguments.length) {
                  case 0:
                    return new C();
                  case 1:
                    return new C(a);
                  case 2:
                    return new C(a, b);
                }
                return new C(a, b, c);
              }
              return C.apply(this, arguments);
            };
            F[PROTOTYPE] = C[PROTOTYPE];
            return F;
          }(out) : IS_PROTO && typeof out == "function" ? ctx(Function.call, out) : out;
          if (IS_PROTO) {
            (exports2.virtual || (exports2.virtual = {}))[key] = out;
            if (type & $export.R && expProto && !expProto[key])
              hide(expProto, key, out);
          }
        }
      };
      $export.F = 1;
      $export.G = 2;
      $export.S = 4;
      $export.P = 8;
      $export.B = 16;
      $export.W = 32;
      $export.U = 64;
      $export.R = 128;
      module.exports = $export;
    }
  });

  // ../../node_modules/core-js/library/modules/_object-pie.js
  var require_object_pie = __commonJS({
    "../../node_modules/core-js/library/modules/_object-pie.js"(exports) {
      exports.f = {}.propertyIsEnumerable;
    }
  });

  // ../../node_modules/core-js/library/modules/_cof.js
  var require_cof = __commonJS({
    "../../node_modules/core-js/library/modules/_cof.js"(exports, module) {
      var toString = {}.toString;
      module.exports = function(it) {
        return toString.call(it).slice(8, -1);
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_iobject.js
  var require_iobject = __commonJS({
    "../../node_modules/core-js/library/modules/_iobject.js"(exports, module) {
      var cof = require_cof();
      module.exports = Object("z").propertyIsEnumerable(0) ? Object : function(it) {
        return cof(it) == "String" ? it.split("") : Object(it);
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_defined.js
  var require_defined = __commonJS({
    "../../node_modules/core-js/library/modules/_defined.js"(exports, module) {
      module.exports = function(it) {
        if (it == void 0)
          throw TypeError("Can't call method on  " + it);
        return it;
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_to-iobject.js
  var require_to_iobject = __commonJS({
    "../../node_modules/core-js/library/modules/_to-iobject.js"(exports, module) {
      var IObject = require_iobject();
      var defined = require_defined();
      module.exports = function(it) {
        return IObject(defined(it));
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_object-gopd.js
  var require_object_gopd = __commonJS({
    "../../node_modules/core-js/library/modules/_object-gopd.js"(exports) {
      var pIE = require_object_pie();
      var createDesc = require_property_desc();
      var toIObject = require_to_iobject();
      var toPrimitive = require_to_primitive();
      var has = require_has();
      var IE8_DOM_DEFINE = require_ie8_dom_define();
      var gOPD = Object.getOwnPropertyDescriptor;
      exports.f = require_descriptors() ? gOPD : function getOwnPropertyDescriptor(O, P) {
        O = toIObject(O);
        P = toPrimitive(P, true);
        if (IE8_DOM_DEFINE)
          try {
            return gOPD(O, P);
          } catch (e) {
          }
        if (has(O, P))
          return createDesc(!pIE.f.call(O, P), O[P]);
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_set-proto.js
  var require_set_proto = __commonJS({
    "../../node_modules/core-js/library/modules/_set-proto.js"(exports, module) {
      var isObject = require_is_object();
      var anObject = require_an_object();
      var check = function(O, proto) {
        anObject(O);
        if (!isObject(proto) && proto !== null)
          throw TypeError(proto + ": can't set as prototype!");
      };
      module.exports = {
        set: Object.setPrototypeOf || ("__proto__" in {} ? function(test, buggy, set) {
          try {
            set = require_ctx()(Function.call, require_object_gopd().f(Object.prototype, "__proto__").set, 2);
            set(test, []);
            buggy = !(test instanceof Array);
          } catch (e) {
            buggy = true;
          }
          return function setPrototypeOf(O, proto) {
            check(O, proto);
            if (buggy)
              O.__proto__ = proto;
            else
              set(O, proto);
            return O;
          };
        }({}, false) : void 0),
        check
      };
    }
  });

  // ../../node_modules/core-js/library/modules/es6.object.set-prototype-of.js
  var require_es6_object_set_prototype_of = __commonJS({
    "../../node_modules/core-js/library/modules/es6.object.set-prototype-of.js"() {
      var $export = require_export();
      $export($export.S, "Object", { setPrototypeOf: require_set_proto().set });
    }
  });

  // ../../node_modules/core-js/library/fn/object/set-prototype-of.js
  var require_set_prototype_of = __commonJS({
    "../../node_modules/core-js/library/fn/object/set-prototype-of.js"(exports, module) {
      require_es6_object_set_prototype_of();
      module.exports = require_core().Object.setPrototypeOf;
    }
  });

  // ../../node_modules/babel-runtime/core-js/object/set-prototype-of.js
  var require_set_prototype_of2 = __commonJS({
    "../../node_modules/babel-runtime/core-js/object/set-prototype-of.js"(exports, module) {
      module.exports = { "default": require_set_prototype_of(), __esModule: true };
    }
  });

  // ../../node_modules/core-js/library/modules/_to-integer.js
  var require_to_integer = __commonJS({
    "../../node_modules/core-js/library/modules/_to-integer.js"(exports, module) {
      var ceil = Math.ceil;
      var floor = Math.floor;
      module.exports = function(it) {
        return isNaN(it = +it) ? 0 : (it > 0 ? floor : ceil)(it);
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_to-length.js
  var require_to_length = __commonJS({
    "../../node_modules/core-js/library/modules/_to-length.js"(exports, module) {
      var toInteger = require_to_integer();
      var min = Math.min;
      module.exports = function(it) {
        return it > 0 ? min(toInteger(it), 9007199254740991) : 0;
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_to-absolute-index.js
  var require_to_absolute_index = __commonJS({
    "../../node_modules/core-js/library/modules/_to-absolute-index.js"(exports, module) {
      var toInteger = require_to_integer();
      var max = Math.max;
      var min = Math.min;
      module.exports = function(index, length) {
        index = toInteger(index);
        return index < 0 ? max(index + length, 0) : min(index, length);
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_array-includes.js
  var require_array_includes = __commonJS({
    "../../node_modules/core-js/library/modules/_array-includes.js"(exports, module) {
      var toIObject = require_to_iobject();
      var toLength = require_to_length();
      var toAbsoluteIndex = require_to_absolute_index();
      module.exports = function(IS_INCLUDES) {
        return function($this, el, fromIndex) {
          var O = toIObject($this);
          var length = toLength(O.length);
          var index = toAbsoluteIndex(fromIndex, length);
          var value;
          if (IS_INCLUDES && el != el)
            while (length > index) {
              value = O[index++];
              if (value != value)
                return true;
            }
          else
            for (; length > index; index++)
              if (IS_INCLUDES || index in O) {
                if (O[index] === el)
                  return IS_INCLUDES || index || 0;
              }
          return !IS_INCLUDES && -1;
        };
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_library.js
  var require_library = __commonJS({
    "../../node_modules/core-js/library/modules/_library.js"(exports, module) {
      module.exports = true;
    }
  });

  // ../../node_modules/core-js/library/modules/_shared.js
  var require_shared = __commonJS({
    "../../node_modules/core-js/library/modules/_shared.js"(exports, module) {
      var core = require_core();
      var global2 = require_global();
      var SHARED = "__core-js_shared__";
      var store = global2[SHARED] || (global2[SHARED] = {});
      (module.exports = function(key, value) {
        return store[key] || (store[key] = value !== void 0 ? value : {});
      })("versions", []).push({
        version: core.version,
        mode: require_library() ? "pure" : "global",
        copyright: "\xA9 2020 Denis Pushkarev (zloirock.ru)"
      });
    }
  });

  // ../../node_modules/core-js/library/modules/_uid.js
  var require_uid = __commonJS({
    "../../node_modules/core-js/library/modules/_uid.js"(exports, module) {
      var id = 0;
      var px = Math.random();
      module.exports = function(key) {
        return "Symbol(".concat(key === void 0 ? "" : key, ")_", (++id + px).toString(36));
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_shared-key.js
  var require_shared_key = __commonJS({
    "../../node_modules/core-js/library/modules/_shared-key.js"(exports, module) {
      var shared = require_shared()("keys");
      var uid = require_uid();
      module.exports = function(key) {
        return shared[key] || (shared[key] = uid(key));
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_object-keys-internal.js
  var require_object_keys_internal = __commonJS({
    "../../node_modules/core-js/library/modules/_object-keys-internal.js"(exports, module) {
      var has = require_has();
      var toIObject = require_to_iobject();
      var arrayIndexOf = require_array_includes()(false);
      var IE_PROTO = require_shared_key()("IE_PROTO");
      module.exports = function(object, names) {
        var O = toIObject(object);
        var i = 0;
        var result = [];
        var key;
        for (key in O)
          if (key != IE_PROTO)
            has(O, key) && result.push(key);
        while (names.length > i)
          if (has(O, key = names[i++])) {
            ~arrayIndexOf(result, key) || result.push(key);
          }
        return result;
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_enum-bug-keys.js
  var require_enum_bug_keys = __commonJS({
    "../../node_modules/core-js/library/modules/_enum-bug-keys.js"(exports, module) {
      module.exports = "constructor,hasOwnProperty,isPrototypeOf,propertyIsEnumerable,toLocaleString,toString,valueOf".split(",");
    }
  });

  // ../../node_modules/core-js/library/modules/_object-keys.js
  var require_object_keys = __commonJS({
    "../../node_modules/core-js/library/modules/_object-keys.js"(exports, module) {
      var $keys = require_object_keys_internal();
      var enumBugKeys = require_enum_bug_keys();
      module.exports = Object.keys || function keys(O) {
        return $keys(O, enumBugKeys);
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_object-dps.js
  var require_object_dps = __commonJS({
    "../../node_modules/core-js/library/modules/_object-dps.js"(exports, module) {
      var dP = require_object_dp();
      var anObject = require_an_object();
      var getKeys2 = require_object_keys();
      module.exports = require_descriptors() ? Object.defineProperties : function defineProperties(O, Properties) {
        anObject(O);
        var keys = getKeys2(Properties);
        var length = keys.length;
        var i = 0;
        var P;
        while (length > i)
          dP.f(O, P = keys[i++], Properties[P]);
        return O;
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_html.js
  var require_html = __commonJS({
    "../../node_modules/core-js/library/modules/_html.js"(exports, module) {
      var document2 = require_global().document;
      module.exports = document2 && document2.documentElement;
    }
  });

  // ../../node_modules/core-js/library/modules/_object-create.js
  var require_object_create = __commonJS({
    "../../node_modules/core-js/library/modules/_object-create.js"(exports, module) {
      var anObject = require_an_object();
      var dPs = require_object_dps();
      var enumBugKeys = require_enum_bug_keys();
      var IE_PROTO = require_shared_key()("IE_PROTO");
      var Empty = function() {
      };
      var PROTOTYPE = "prototype";
      var createDict = function() {
        var iframe = require_dom_create()("iframe");
        var i = enumBugKeys.length;
        var lt = "<";
        var gt = ">";
        var iframeDocument;
        iframe.style.display = "none";
        require_html().appendChild(iframe);
        iframe.src = "javascript:";
        iframeDocument = iframe.contentWindow.document;
        iframeDocument.open();
        iframeDocument.write(lt + "script" + gt + "document.F=Object" + lt + "/script" + gt);
        iframeDocument.close();
        createDict = iframeDocument.F;
        while (i--)
          delete createDict[PROTOTYPE][enumBugKeys[i]];
        return createDict();
      };
      module.exports = Object.create || function create(O, Properties) {
        var result;
        if (O !== null) {
          Empty[PROTOTYPE] = anObject(O);
          result = new Empty();
          Empty[PROTOTYPE] = null;
          result[IE_PROTO] = O;
        } else
          result = createDict();
        return Properties === void 0 ? result : dPs(result, Properties);
      };
    }
  });

  // ../../node_modules/core-js/library/modules/es6.object.create.js
  var require_es6_object_create = __commonJS({
    "../../node_modules/core-js/library/modules/es6.object.create.js"() {
      var $export = require_export();
      $export($export.S, "Object", { create: require_object_create() });
    }
  });

  // ../../node_modules/core-js/library/fn/object/create.js
  var require_create = __commonJS({
    "../../node_modules/core-js/library/fn/object/create.js"(exports, module) {
      require_es6_object_create();
      var $Object = require_core().Object;
      module.exports = function create(P, D) {
        return $Object.create(P, D);
      };
    }
  });

  // ../../node_modules/babel-runtime/core-js/object/create.js
  var require_create2 = __commonJS({
    "../../node_modules/babel-runtime/core-js/object/create.js"(exports, module) {
      module.exports = { "default": require_create(), __esModule: true };
    }
  });

  // ../../node_modules/core-js/library/modules/_string-at.js
  var require_string_at = __commonJS({
    "../../node_modules/core-js/library/modules/_string-at.js"(exports, module) {
      var toInteger = require_to_integer();
      var defined = require_defined();
      module.exports = function(TO_STRING) {
        return function(that, pos) {
          var s = String(defined(that));
          var i = toInteger(pos);
          var l = s.length;
          var a, b;
          if (i < 0 || i >= l)
            return TO_STRING ? "" : void 0;
          a = s.charCodeAt(i);
          return a < 55296 || a > 56319 || i + 1 === l || (b = s.charCodeAt(i + 1)) < 56320 || b > 57343 ? TO_STRING ? s.charAt(i) : a : TO_STRING ? s.slice(i, i + 2) : (a - 55296 << 10) + (b - 56320) + 65536;
        };
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_redefine.js
  var require_redefine = __commonJS({
    "../../node_modules/core-js/library/modules/_redefine.js"(exports, module) {
      module.exports = require_hide();
    }
  });

  // ../../node_modules/core-js/library/modules/_iterators.js
  var require_iterators = __commonJS({
    "../../node_modules/core-js/library/modules/_iterators.js"(exports, module) {
      module.exports = {};
    }
  });

  // ../../node_modules/core-js/library/modules/_wks.js
  var require_wks = __commonJS({
    "../../node_modules/core-js/library/modules/_wks.js"(exports, module) {
      var store = require_shared()("wks");
      var uid = require_uid();
      var Symbol2 = require_global().Symbol;
      var USE_SYMBOL = typeof Symbol2 == "function";
      var $exports = module.exports = function(name) {
        return store[name] || (store[name] = USE_SYMBOL && Symbol2[name] || (USE_SYMBOL ? Symbol2 : uid)("Symbol." + name));
      };
      $exports.store = store;
    }
  });

  // ../../node_modules/core-js/library/modules/_set-to-string-tag.js
  var require_set_to_string_tag = __commonJS({
    "../../node_modules/core-js/library/modules/_set-to-string-tag.js"(exports, module) {
      var def = require_object_dp().f;
      var has = require_has();
      var TAG = require_wks()("toStringTag");
      module.exports = function(it, tag, stat) {
        if (it && !has(it = stat ? it : it.prototype, TAG))
          def(it, TAG, { configurable: true, value: tag });
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_iter-create.js
  var require_iter_create = __commonJS({
    "../../node_modules/core-js/library/modules/_iter-create.js"(exports, module) {
      "use strict";
      var create = require_object_create();
      var descriptor = require_property_desc();
      var setToStringTag = require_set_to_string_tag();
      var IteratorPrototype = {};
      require_hide()(IteratorPrototype, require_wks()("iterator"), function() {
        return this;
      });
      module.exports = function(Constructor, NAME, next) {
        Constructor.prototype = create(IteratorPrototype, { next: descriptor(1, next) });
        setToStringTag(Constructor, NAME + " Iterator");
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_to-object.js
  var require_to_object = __commonJS({
    "../../node_modules/core-js/library/modules/_to-object.js"(exports, module) {
      var defined = require_defined();
      module.exports = function(it) {
        return Object(defined(it));
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_object-gpo.js
  var require_object_gpo = __commonJS({
    "../../node_modules/core-js/library/modules/_object-gpo.js"(exports, module) {
      var has = require_has();
      var toObject = require_to_object();
      var IE_PROTO = require_shared_key()("IE_PROTO");
      var ObjectProto = Object.prototype;
      module.exports = Object.getPrototypeOf || function(O) {
        O = toObject(O);
        if (has(O, IE_PROTO))
          return O[IE_PROTO];
        if (typeof O.constructor == "function" && O instanceof O.constructor) {
          return O.constructor.prototype;
        }
        return O instanceof Object ? ObjectProto : null;
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_iter-define.js
  var require_iter_define = __commonJS({
    "../../node_modules/core-js/library/modules/_iter-define.js"(exports, module) {
      "use strict";
      var LIBRARY = require_library();
      var $export = require_export();
      var redefine = require_redefine();
      var hide = require_hide();
      var Iterators = require_iterators();
      var $iterCreate = require_iter_create();
      var setToStringTag = require_set_to_string_tag();
      var getPrototypeOf2 = require_object_gpo();
      var ITERATOR = require_wks()("iterator");
      var BUGGY = !([].keys && "next" in [].keys());
      var FF_ITERATOR = "@@iterator";
      var KEYS = "keys";
      var VALUES = "values";
      var returnThis = function() {
        return this;
      };
      module.exports = function(Base, NAME, Constructor, next, DEFAULT, IS_SET, FORCED) {
        $iterCreate(Constructor, NAME, next);
        var getMethod = function(kind) {
          if (!BUGGY && kind in proto)
            return proto[kind];
          switch (kind) {
            case KEYS:
              return function keys() {
                return new Constructor(this, kind);
              };
            case VALUES:
              return function values() {
                return new Constructor(this, kind);
              };
          }
          return function entries() {
            return new Constructor(this, kind);
          };
        };
        var TAG = NAME + " Iterator";
        var DEF_VALUES = DEFAULT == VALUES;
        var VALUES_BUG = false;
        var proto = Base.prototype;
        var $native = proto[ITERATOR] || proto[FF_ITERATOR] || DEFAULT && proto[DEFAULT];
        var $default = $native || getMethod(DEFAULT);
        var $entries = DEFAULT ? !DEF_VALUES ? $default : getMethod("entries") : void 0;
        var $anyNative = NAME == "Array" ? proto.entries || $native : $native;
        var methods, key, IteratorPrototype;
        if ($anyNative) {
          IteratorPrototype = getPrototypeOf2($anyNative.call(new Base()));
          if (IteratorPrototype !== Object.prototype && IteratorPrototype.next) {
            setToStringTag(IteratorPrototype, TAG, true);
            if (!LIBRARY && typeof IteratorPrototype[ITERATOR] != "function")
              hide(IteratorPrototype, ITERATOR, returnThis);
          }
        }
        if (DEF_VALUES && $native && $native.name !== VALUES) {
          VALUES_BUG = true;
          $default = function values() {
            return $native.call(this);
          };
        }
        if ((!LIBRARY || FORCED) && (BUGGY || VALUES_BUG || !proto[ITERATOR])) {
          hide(proto, ITERATOR, $default);
        }
        Iterators[NAME] = $default;
        Iterators[TAG] = returnThis;
        if (DEFAULT) {
          methods = {
            values: DEF_VALUES ? $default : getMethod(VALUES),
            keys: IS_SET ? $default : getMethod(KEYS),
            entries: $entries
          };
          if (FORCED)
            for (key in methods) {
              if (!(key in proto))
                redefine(proto, key, methods[key]);
            }
          else
            $export($export.P + $export.F * (BUGGY || VALUES_BUG), NAME, methods);
        }
        return methods;
      };
    }
  });

  // ../../node_modules/core-js/library/modules/es6.string.iterator.js
  var require_es6_string_iterator = __commonJS({
    "../../node_modules/core-js/library/modules/es6.string.iterator.js"() {
      "use strict";
      var $at = require_string_at()(true);
      require_iter_define()(String, "String", function(iterated) {
        this._t = String(iterated);
        this._i = 0;
      }, function() {
        var O = this._t;
        var index = this._i;
        var point;
        if (index >= O.length)
          return { value: void 0, done: true };
        point = $at(O, index);
        this._i += point.length;
        return { value: point, done: false };
      });
    }
  });

  // ../../node_modules/core-js/library/modules/_iter-call.js
  var require_iter_call = __commonJS({
    "../../node_modules/core-js/library/modules/_iter-call.js"(exports, module) {
      var anObject = require_an_object();
      module.exports = function(iterator2, fn, value, entries) {
        try {
          return entries ? fn(anObject(value)[0], value[1]) : fn(value);
        } catch (e) {
          var ret = iterator2["return"];
          if (ret !== void 0)
            anObject(ret.call(iterator2));
          throw e;
        }
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_is-array-iter.js
  var require_is_array_iter = __commonJS({
    "../../node_modules/core-js/library/modules/_is-array-iter.js"(exports, module) {
      var Iterators = require_iterators();
      var ITERATOR = require_wks()("iterator");
      var ArrayProto = Array.prototype;
      module.exports = function(it) {
        return it !== void 0 && (Iterators.Array === it || ArrayProto[ITERATOR] === it);
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_create-property.js
  var require_create_property = __commonJS({
    "../../node_modules/core-js/library/modules/_create-property.js"(exports, module) {
      "use strict";
      var $defineProperty = require_object_dp();
      var createDesc = require_property_desc();
      module.exports = function(object, index, value) {
        if (index in object)
          $defineProperty.f(object, index, createDesc(0, value));
        else
          object[index] = value;
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_classof.js
  var require_classof = __commonJS({
    "../../node_modules/core-js/library/modules/_classof.js"(exports, module) {
      var cof = require_cof();
      var TAG = require_wks()("toStringTag");
      var ARG = cof(function() {
        return arguments;
      }()) == "Arguments";
      var tryGet = function(it, key) {
        try {
          return it[key];
        } catch (e) {
        }
      };
      module.exports = function(it) {
        var O, T, B;
        return it === void 0 ? "Undefined" : it === null ? "Null" : typeof (T = tryGet(O = Object(it), TAG)) == "string" ? T : ARG ? cof(O) : (B = cof(O)) == "Object" && typeof O.callee == "function" ? "Arguments" : B;
      };
    }
  });

  // ../../node_modules/core-js/library/modules/core.get-iterator-method.js
  var require_core_get_iterator_method = __commonJS({
    "../../node_modules/core-js/library/modules/core.get-iterator-method.js"(exports, module) {
      var classof = require_classof();
      var ITERATOR = require_wks()("iterator");
      var Iterators = require_iterators();
      module.exports = require_core().getIteratorMethod = function(it) {
        if (it != void 0)
          return it[ITERATOR] || it["@@iterator"] || Iterators[classof(it)];
      };
    }
  });

  // ../../node_modules/core-js/library/modules/_iter-detect.js
  var require_iter_detect = __commonJS({
    "../../node_modules/core-js/library/modules/_iter-detect.js"(exports, module) {
      var ITERATOR = require_wks()("iterator");
      var SAFE_CLOSING = false;
      try {
        riter = [7][ITERATOR]();
        riter["return"] = function() {
          SAFE_CLOSING = true;
        };
        Array.from(riter, function() {
          throw 2;
        });
      } catch (e) {
      }
      var riter;
      module.exports = function(exec, skipClosing) {
        if (!skipClosing && !SAFE_CLOSING)
          return false;
        var safe = false;
        try {
          var arr = [7];
          var iter = arr[ITERATOR]();
          iter.next = function() {
            return { done: safe = true };
          };
          arr[ITERATOR] = function() {
            return iter;
          };
          exec(arr);
        } catch (e) {
        }
        return safe;
      };
    }
  });

  // ../../node_modules/core-js/library/modules/es6.array.from.js
  var require_es6_array_from = __commonJS({
    "../../node_modules/core-js/library/modules/es6.array.from.js"() {
      "use strict";
      var ctx = require_ctx();
      var $export = require_export();
      var toObject = require_to_object();
      var call = require_iter_call();
      var isArrayIter = require_is_array_iter();
      var toLength = require_to_length();
      var createProperty = require_create_property();
      var getIterFn = require_core_get_iterator_method();
      $export($export.S + $export.F * !require_iter_detect()(function(iter) {
        Array.from(iter);
      }), "Array", {
        from: function from2(arrayLike) {
          var O = toObject(arrayLike);
          var C = typeof this == "function" ? this : Array;
          var aLen = arguments.length;
          var mapfn = aLen > 1 ? arguments[1] : void 0;
          var mapping = mapfn !== void 0;
          var index = 0;
          var iterFn = getIterFn(O);
          var length, result, step, iterator2;
          if (mapping)
            mapfn = ctx(mapfn, aLen > 2 ? arguments[2] : void 0, 2);
          if (iterFn != void 0 && !(C == Array && isArrayIter(iterFn))) {
            for (iterator2 = iterFn.call(O), result = new C(); !(step = iterator2.next()).done; index++) {
              createProperty(result, index, mapping ? call(iterator2, mapfn, [step.value, index], true) : step.value);
            }
          } else {
            length = toLength(O.length);
            for (result = new C(length); length > index; index++) {
              createProperty(result, index, mapping ? mapfn(O[index], index) : O[index]);
            }
          }
          result.length = index;
          return result;
        }
      });
    }
  });

  // ../../node_modules/core-js/library/fn/array/from.js
  var require_from = __commonJS({
    "../../node_modules/core-js/library/fn/array/from.js"(exports, module) {
      require_es6_string_iterator();
      require_es6_array_from();
      module.exports = require_core().Array.from;
    }
  });

  // ../../node_modules/babel-runtime/core-js/array/from.js
  var require_from2 = __commonJS({
    "../../node_modules/babel-runtime/core-js/array/from.js"(exports, module) {
      module.exports = { "default": require_from(), __esModule: true };
    }
  });

  // ../../node_modules/core-js/library/modules/_object-sap.js
  var require_object_sap = __commonJS({
    "../../node_modules/core-js/library/modules/_object-sap.js"(exports, module) {
      var $export = require_export();
      var core = require_core();
      var fails = require_fails();
      module.exports = function(KEY, exec) {
        var fn = (core.Object || {})[KEY] || Object[KEY];
        var exp = {};
        exp[KEY] = exec(fn);
        $export($export.S + $export.F * fails(function() {
          fn(1);
        }), "Object", exp);
      };
    }
  });

  // ../../node_modules/core-js/library/modules/es6.object.get-prototype-of.js
  var require_es6_object_get_prototype_of = __commonJS({
    "../../node_modules/core-js/library/modules/es6.object.get-prototype-of.js"() {
      var toObject = require_to_object();
      var $getPrototypeOf = require_object_gpo();
      require_object_sap()("getPrototypeOf", function() {
        return function getPrototypeOf2(it) {
          return $getPrototypeOf(toObject(it));
        };
      });
    }
  });

  // ../../node_modules/core-js/library/fn/object/get-prototype-of.js
  var require_get_prototype_of = __commonJS({
    "../../node_modules/core-js/library/fn/object/get-prototype-of.js"(exports, module) {
      require_es6_object_get_prototype_of();
      module.exports = require_core().Object.getPrototypeOf;
    }
  });

  // ../../node_modules/babel-runtime/core-js/object/get-prototype-of.js
  var require_get_prototype_of2 = __commonJS({
    "../../node_modules/babel-runtime/core-js/object/get-prototype-of.js"(exports, module) {
      module.exports = { "default": require_get_prototype_of(), __esModule: true };
    }
  });

  // ../../node_modules/core-js/library/modules/es6.object.get-own-property-descriptor.js
  var require_es6_object_get_own_property_descriptor = __commonJS({
    "../../node_modules/core-js/library/modules/es6.object.get-own-property-descriptor.js"() {
      var toIObject = require_to_iobject();
      var $getOwnPropertyDescriptor = require_object_gopd().f;
      require_object_sap()("getOwnPropertyDescriptor", function() {
        return function getOwnPropertyDescriptor(it, key) {
          return $getOwnPropertyDescriptor(toIObject(it), key);
        };
      });
    }
  });

  // ../../node_modules/core-js/library/fn/object/get-own-property-descriptor.js
  var require_get_own_property_descriptor = __commonJS({
    "../../node_modules/core-js/library/fn/object/get-own-property-descriptor.js"(exports, module) {
      require_es6_object_get_own_property_descriptor();
      var $Object = require_core().Object;
      module.exports = function getOwnPropertyDescriptor(it, key) {
        return $Object.getOwnPropertyDescriptor(it, key);
      };
    }
  });

  // ../../node_modules/babel-runtime/core-js/object/get-own-property-descriptor.js
  var require_get_own_property_descriptor2 = __commonJS({
    "../../node_modules/babel-runtime/core-js/object/get-own-property-descriptor.js"(exports, module) {
      module.exports = { "default": require_get_own_property_descriptor(), __esModule: true };
    }
  });

  // ../../node_modules/core-js/library/modules/es6.object.define-property.js
  var require_es6_object_define_property = __commonJS({
    "../../node_modules/core-js/library/modules/es6.object.define-property.js"() {
      var $export = require_export();
      $export($export.S + $export.F * !require_descriptors(), "Object", { defineProperty: require_object_dp().f });
    }
  });

  // ../../node_modules/core-js/library/fn/object/define-property.js
  var require_define_property = __commonJS({
    "../../node_modules/core-js/library/fn/object/define-property.js"(exports, module) {
      require_es6_object_define_property();
      var $Object = require_core().Object;
      module.exports = function defineProperty(it, key, desc) {
        return $Object.defineProperty(it, key, desc);
      };
    }
  });

  // ../../node_modules/babel-runtime/core-js/object/define-property.js
  var require_define_property2 = __commonJS({
    "../../node_modules/babel-runtime/core-js/object/define-property.js"(exports, module) {
      module.exports = { "default": require_define_property(), __esModule: true };
    }
  });

  // ../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/util/root.js
  var require_root = __commonJS({
    "../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/util/root.js"(exports) {
      "use strict";
      var __window = typeof window !== "undefined" && window;
      var __self = typeof self !== "undefined" && typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope && self;
      var __global = typeof global !== "undefined" && global;
      var _root = __window || __global || __self;
      exports.root = _root;
      (function() {
        if (!_root) {
          throw new Error("RxJS could not find any global context (window, self, global)");
        }
      })();
    }
  });

  // ../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/util/isFunction.js
  var require_isFunction = __commonJS({
    "../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/util/isFunction.js"(exports) {
      "use strict";
      function isFunction2(x) {
        return typeof x === "function";
      }
      exports.isFunction = isFunction2;
    }
  });

  // ../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/util/isArray.js
  var require_isArray = __commonJS({
    "../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/util/isArray.js"(exports) {
      "use strict";
      exports.isArray = Array.isArray || function(x) {
        return x && typeof x.length === "number";
      };
    }
  });

  // ../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/util/isObject.js
  var require_isObject = __commonJS({
    "../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/util/isObject.js"(exports) {
      "use strict";
      function isObject(x) {
        return x != null && typeof x === "object";
      }
      exports.isObject = isObject;
    }
  });

  // ../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/util/errorObject.js
  var require_errorObject = __commonJS({
    "../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/util/errorObject.js"(exports) {
      "use strict";
      exports.errorObject = { e: {} };
    }
  });

  // ../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/util/tryCatch.js
  var require_tryCatch = __commonJS({
    "../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/util/tryCatch.js"(exports) {
      "use strict";
      var errorObject_1 = require_errorObject();
      var tryCatchTarget;
      function tryCatcher() {
        try {
          return tryCatchTarget.apply(this, arguments);
        } catch (e) {
          errorObject_1.errorObject.e = e;
          return errorObject_1.errorObject;
        }
      }
      function tryCatch(fn) {
        tryCatchTarget = fn;
        return tryCatcher;
      }
      exports.tryCatch = tryCatch;
    }
  });

  // ../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/util/UnsubscriptionError.js
  var require_UnsubscriptionError = __commonJS({
    "../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/util/UnsubscriptionError.js"(exports) {
      "use strict";
      var __extends6 = exports && exports.__extends || function(d, b) {
        for (var p in b)
          if (b.hasOwnProperty(p))
            d[p] = b[p];
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
      var UnsubscriptionError2 = function(_super) {
        __extends6(UnsubscriptionError3, _super);
        function UnsubscriptionError3(errors) {
          _super.call(this);
          this.errors = errors;
          var err = Error.call(this, errors ? errors.length + " errors occurred during unsubscription:\n  " + errors.map(function(err2, i) {
            return i + 1 + ") " + err2.toString();
          }).join("\n  ") : "");
          this.name = err.name = "UnsubscriptionError";
          this.stack = err.stack;
          this.message = err.message;
        }
        return UnsubscriptionError3;
      }(Error);
      exports.UnsubscriptionError = UnsubscriptionError2;
    }
  });

  // ../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/Subscription.js
  var require_Subscription = __commonJS({
    "../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/Subscription.js"(exports) {
      "use strict";
      var isArray_1 = require_isArray();
      var isObject_1 = require_isObject();
      var isFunction_1 = require_isFunction();
      var tryCatch_1 = require_tryCatch();
      var errorObject_1 = require_errorObject();
      var UnsubscriptionError_1 = require_UnsubscriptionError();
      var Subscription2 = function() {
        function Subscription3(unsubscribe) {
          this.closed = false;
          this._parent = null;
          this._parents = null;
          this._subscriptions = null;
          if (unsubscribe) {
            this._unsubscribe = unsubscribe;
          }
        }
        Subscription3.prototype.unsubscribe = function() {
          var hasErrors = false;
          var errors;
          if (this.closed) {
            return;
          }
          var _a = this, _parent = _a._parent, _parents = _a._parents, _unsubscribe = _a._unsubscribe, _subscriptions = _a._subscriptions;
          this.closed = true;
          this._parent = null;
          this._parents = null;
          this._subscriptions = null;
          var index = -1;
          var len = _parents ? _parents.length : 0;
          while (_parent) {
            _parent.remove(this);
            _parent = ++index < len && _parents[index] || null;
          }
          if (isFunction_1.isFunction(_unsubscribe)) {
            var trial = tryCatch_1.tryCatch(_unsubscribe).call(this);
            if (trial === errorObject_1.errorObject) {
              hasErrors = true;
              errors = errors || (errorObject_1.errorObject.e instanceof UnsubscriptionError_1.UnsubscriptionError ? flattenUnsubscriptionErrors(errorObject_1.errorObject.e.errors) : [errorObject_1.errorObject.e]);
            }
          }
          if (isArray_1.isArray(_subscriptions)) {
            index = -1;
            len = _subscriptions.length;
            while (++index < len) {
              var sub = _subscriptions[index];
              if (isObject_1.isObject(sub)) {
                var trial = tryCatch_1.tryCatch(sub.unsubscribe).call(sub);
                if (trial === errorObject_1.errorObject) {
                  hasErrors = true;
                  errors = errors || [];
                  var err = errorObject_1.errorObject.e;
                  if (err instanceof UnsubscriptionError_1.UnsubscriptionError) {
                    errors = errors.concat(flattenUnsubscriptionErrors(err.errors));
                  } else {
                    errors.push(err);
                  }
                }
              }
            }
          }
          if (hasErrors) {
            throw new UnsubscriptionError_1.UnsubscriptionError(errors);
          }
        };
        Subscription3.prototype.add = function(teardown) {
          if (!teardown || teardown === Subscription3.EMPTY) {
            return Subscription3.EMPTY;
          }
          if (teardown === this) {
            return this;
          }
          var subscription = teardown;
          switch (typeof teardown) {
            case "function":
              subscription = new Subscription3(teardown);
            case "object":
              if (subscription.closed || typeof subscription.unsubscribe !== "function") {
                return subscription;
              } else if (this.closed) {
                subscription.unsubscribe();
                return subscription;
              } else if (typeof subscription._addParent !== "function") {
                var tmp = subscription;
                subscription = new Subscription3();
                subscription._subscriptions = [tmp];
              }
              break;
            default:
              throw new Error("unrecognized teardown " + teardown + " added to Subscription.");
          }
          var subscriptions = this._subscriptions || (this._subscriptions = []);
          subscriptions.push(subscription);
          subscription._addParent(this);
          return subscription;
        };
        Subscription3.prototype.remove = function(subscription) {
          var subscriptions = this._subscriptions;
          if (subscriptions) {
            var subscriptionIndex = subscriptions.indexOf(subscription);
            if (subscriptionIndex !== -1) {
              subscriptions.splice(subscriptionIndex, 1);
            }
          }
        };
        Subscription3.prototype._addParent = function(parent) {
          var _a = this, _parent = _a._parent, _parents = _a._parents;
          if (!_parent || _parent === parent) {
            this._parent = parent;
          } else if (!_parents) {
            this._parents = [parent];
          } else if (_parents.indexOf(parent) === -1) {
            _parents.push(parent);
          }
        };
        Subscription3.EMPTY = function(empty) {
          empty.closed = true;
          return empty;
        }(new Subscription3());
        return Subscription3;
      }();
      exports.Subscription = Subscription2;
      function flattenUnsubscriptionErrors(errors) {
        return errors.reduce(function(errs, err) {
          return errs.concat(err instanceof UnsubscriptionError_1.UnsubscriptionError ? err.errors : err);
        }, []);
      }
    }
  });

  // ../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/Observer.js
  var require_Observer = __commonJS({
    "../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/Observer.js"(exports) {
      "use strict";
      exports.empty = {
        closed: true,
        next: function(value) {
        },
        error: function(err) {
          throw err;
        },
        complete: function() {
        }
      };
    }
  });

  // ../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/symbol/rxSubscriber.js
  var require_rxSubscriber = __commonJS({
    "../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/symbol/rxSubscriber.js"(exports) {
      "use strict";
      var root_1 = require_root();
      var Symbol2 = root_1.root.Symbol;
      exports.rxSubscriber = typeof Symbol2 === "function" && typeof Symbol2.for === "function" ? Symbol2.for("rxSubscriber") : "@@rxSubscriber";
      exports.$$rxSubscriber = exports.rxSubscriber;
    }
  });

  // ../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/Subscriber.js
  var require_Subscriber = __commonJS({
    "../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/Subscriber.js"(exports) {
      "use strict";
      var __extends6 = exports && exports.__extends || function(d, b) {
        for (var p in b)
          if (b.hasOwnProperty(p))
            d[p] = b[p];
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
      var isFunction_1 = require_isFunction();
      var Subscription_1 = require_Subscription();
      var Observer_1 = require_Observer();
      var rxSubscriber_1 = require_rxSubscriber();
      var Subscriber2 = function(_super) {
        __extends6(Subscriber3, _super);
        function Subscriber3(destinationOrNext, error, complete) {
          _super.call(this);
          this.syncErrorValue = null;
          this.syncErrorThrown = false;
          this.syncErrorThrowable = false;
          this.isStopped = false;
          switch (arguments.length) {
            case 0:
              this.destination = Observer_1.empty;
              break;
            case 1:
              if (!destinationOrNext) {
                this.destination = Observer_1.empty;
                break;
              }
              if (typeof destinationOrNext === "object") {
                if (destinationOrNext instanceof Subscriber3) {
                  this.destination = destinationOrNext;
                  this.destination.add(this);
                } else {
                  this.syncErrorThrowable = true;
                  this.destination = new SafeSubscriber2(this, destinationOrNext);
                }
                break;
              }
            default:
              this.syncErrorThrowable = true;
              this.destination = new SafeSubscriber2(this, destinationOrNext, error, complete);
              break;
          }
        }
        Subscriber3.prototype[rxSubscriber_1.rxSubscriber] = function() {
          return this;
        };
        Subscriber3.create = function(next, error, complete) {
          var subscriber = new Subscriber3(next, error, complete);
          subscriber.syncErrorThrowable = false;
          return subscriber;
        };
        Subscriber3.prototype.next = function(value) {
          if (!this.isStopped) {
            this._next(value);
          }
        };
        Subscriber3.prototype.error = function(err) {
          if (!this.isStopped) {
            this.isStopped = true;
            this._error(err);
          }
        };
        Subscriber3.prototype.complete = function() {
          if (!this.isStopped) {
            this.isStopped = true;
            this._complete();
          }
        };
        Subscriber3.prototype.unsubscribe = function() {
          if (this.closed) {
            return;
          }
          this.isStopped = true;
          _super.prototype.unsubscribe.call(this);
        };
        Subscriber3.prototype._next = function(value) {
          this.destination.next(value);
        };
        Subscriber3.prototype._error = function(err) {
          this.destination.error(err);
          this.unsubscribe();
        };
        Subscriber3.prototype._complete = function() {
          this.destination.complete();
          this.unsubscribe();
        };
        Subscriber3.prototype._unsubscribeAndRecycle = function() {
          var _a = this, _parent = _a._parent, _parents = _a._parents;
          this._parent = null;
          this._parents = null;
          this.unsubscribe();
          this.closed = false;
          this.isStopped = false;
          this._parent = _parent;
          this._parents = _parents;
          return this;
        };
        return Subscriber3;
      }(Subscription_1.Subscription);
      exports.Subscriber = Subscriber2;
      var SafeSubscriber2 = function(_super) {
        __extends6(SafeSubscriber3, _super);
        function SafeSubscriber3(_parentSubscriber, observerOrNext, error, complete) {
          _super.call(this);
          this._parentSubscriber = _parentSubscriber;
          var next;
          var context2 = this;
          if (isFunction_1.isFunction(observerOrNext)) {
            next = observerOrNext;
          } else if (observerOrNext) {
            next = observerOrNext.next;
            error = observerOrNext.error;
            complete = observerOrNext.complete;
            if (observerOrNext !== Observer_1.empty) {
              context2 = Object.create(observerOrNext);
              if (isFunction_1.isFunction(context2.unsubscribe)) {
                this.add(context2.unsubscribe.bind(context2));
              }
              context2.unsubscribe = this.unsubscribe.bind(this);
            }
          }
          this._context = context2;
          this._next = next;
          this._error = error;
          this._complete = complete;
        }
        SafeSubscriber3.prototype.next = function(value) {
          if (!this.isStopped && this._next) {
            var _parentSubscriber = this._parentSubscriber;
            if (!_parentSubscriber.syncErrorThrowable) {
              this.__tryOrUnsub(this._next, value);
            } else if (this.__tryOrSetError(_parentSubscriber, this._next, value)) {
              this.unsubscribe();
            }
          }
        };
        SafeSubscriber3.prototype.error = function(err) {
          if (!this.isStopped) {
            var _parentSubscriber = this._parentSubscriber;
            if (this._error) {
              if (!_parentSubscriber.syncErrorThrowable) {
                this.__tryOrUnsub(this._error, err);
                this.unsubscribe();
              } else {
                this.__tryOrSetError(_parentSubscriber, this._error, err);
                this.unsubscribe();
              }
            } else if (!_parentSubscriber.syncErrorThrowable) {
              this.unsubscribe();
              throw err;
            } else {
              _parentSubscriber.syncErrorValue = err;
              _parentSubscriber.syncErrorThrown = true;
              this.unsubscribe();
            }
          }
        };
        SafeSubscriber3.prototype.complete = function() {
          var _this = this;
          if (!this.isStopped) {
            var _parentSubscriber = this._parentSubscriber;
            if (this._complete) {
              var wrappedComplete = function() {
                return _this._complete.call(_this._context);
              };
              if (!_parentSubscriber.syncErrorThrowable) {
                this.__tryOrUnsub(wrappedComplete);
                this.unsubscribe();
              } else {
                this.__tryOrSetError(_parentSubscriber, wrappedComplete);
                this.unsubscribe();
              }
            } else {
              this.unsubscribe();
            }
          }
        };
        SafeSubscriber3.prototype.__tryOrUnsub = function(fn, value) {
          try {
            fn.call(this._context, value);
          } catch (err) {
            this.unsubscribe();
            throw err;
          }
        };
        SafeSubscriber3.prototype.__tryOrSetError = function(parent, fn, value) {
          try {
            fn.call(this._context, value);
          } catch (err) {
            parent.syncErrorValue = err;
            parent.syncErrorThrown = true;
            return true;
          }
          return false;
        };
        SafeSubscriber3.prototype._unsubscribe = function() {
          var _parentSubscriber = this._parentSubscriber;
          this._context = null;
          this._parentSubscriber = null;
          _parentSubscriber.unsubscribe();
        };
        return SafeSubscriber3;
      }(Subscriber2);
    }
  });

  // ../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/util/toSubscriber.js
  var require_toSubscriber = __commonJS({
    "../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/util/toSubscriber.js"(exports) {
      "use strict";
      var Subscriber_1 = require_Subscriber();
      var rxSubscriber_1 = require_rxSubscriber();
      var Observer_1 = require_Observer();
      function toSubscriber(nextOrObserver, error, complete) {
        if (nextOrObserver) {
          if (nextOrObserver instanceof Subscriber_1.Subscriber) {
            return nextOrObserver;
          }
          if (nextOrObserver[rxSubscriber_1.rxSubscriber]) {
            return nextOrObserver[rxSubscriber_1.rxSubscriber]();
          }
        }
        if (!nextOrObserver && !error && !complete) {
          return new Subscriber_1.Subscriber(Observer_1.empty);
        }
        return new Subscriber_1.Subscriber(nextOrObserver, error, complete);
      }
      exports.toSubscriber = toSubscriber;
    }
  });

  // ../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/symbol/observable.js
  var require_observable = __commonJS({
    "../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/symbol/observable.js"(exports) {
      "use strict";
      var root_1 = require_root();
      function getSymbolObservable(context2) {
        var $$observable;
        var Symbol2 = context2.Symbol;
        if (typeof Symbol2 === "function") {
          if (Symbol2.observable) {
            $$observable = Symbol2.observable;
          } else {
            $$observable = Symbol2("observable");
            Symbol2.observable = $$observable;
          }
        } else {
          $$observable = "@@observable";
        }
        return $$observable;
      }
      exports.getSymbolObservable = getSymbolObservable;
      exports.observable = getSymbolObservable(root_1.root);
      exports.$$observable = exports.observable;
    }
  });

  // ../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/Observable.js
  var require_Observable = __commonJS({
    "../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/Observable.js"(exports) {
      "use strict";
      var root_1 = require_root();
      var toSubscriber_1 = require_toSubscriber();
      var observable_1 = require_observable();
      var Observable2 = function() {
        function Observable3(subscribe) {
          this._isScalar = false;
          if (subscribe) {
            this._subscribe = subscribe;
          }
        }
        Observable3.prototype.lift = function(operator) {
          var observable2 = new Observable3();
          observable2.source = this;
          observable2.operator = operator;
          return observable2;
        };
        Observable3.prototype.subscribe = function(observerOrNext, error, complete) {
          var operator = this.operator;
          var sink = toSubscriber_1.toSubscriber(observerOrNext, error, complete);
          if (operator) {
            operator.call(sink, this.source);
          } else {
            sink.add(this.source ? this._subscribe(sink) : this._trySubscribe(sink));
          }
          if (sink.syncErrorThrowable) {
            sink.syncErrorThrowable = false;
            if (sink.syncErrorThrown) {
              throw sink.syncErrorValue;
            }
          }
          return sink;
        };
        Observable3.prototype._trySubscribe = function(sink) {
          try {
            return this._subscribe(sink);
          } catch (err) {
            sink.syncErrorThrown = true;
            sink.syncErrorValue = err;
            sink.error(err);
          }
        };
        Observable3.prototype.forEach = function(next, PromiseCtor) {
          var _this = this;
          if (!PromiseCtor) {
            if (root_1.root.Rx && root_1.root.Rx.config && root_1.root.Rx.config.Promise) {
              PromiseCtor = root_1.root.Rx.config.Promise;
            } else if (root_1.root.Promise) {
              PromiseCtor = root_1.root.Promise;
            }
          }
          if (!PromiseCtor) {
            throw new Error("no Promise impl found");
          }
          return new PromiseCtor(function(resolve, reject) {
            var subscription;
            subscription = _this.subscribe(function(value) {
              if (subscription) {
                try {
                  next(value);
                } catch (err) {
                  reject(err);
                  subscription.unsubscribe();
                }
              } else {
                next(value);
              }
            }, reject, resolve);
          });
        };
        Observable3.prototype._subscribe = function(subscriber) {
          return this.source.subscribe(subscriber);
        };
        Observable3.prototype[observable_1.observable] = function() {
          return this;
        };
        Observable3.create = function(subscribe) {
          return new Observable3(subscribe);
        };
        return Observable3;
      }();
      exports.Observable = Observable2;
    }
  });

  // ../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/observable/PromiseObservable.js
  var require_PromiseObservable = __commonJS({
    "../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/observable/PromiseObservable.js"(exports) {
      "use strict";
      var __extends6 = exports && exports.__extends || function(d, b) {
        for (var p in b)
          if (b.hasOwnProperty(p))
            d[p] = b[p];
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
      var root_1 = require_root();
      var Observable_1 = require_Observable();
      var PromiseObservable = function(_super) {
        __extends6(PromiseObservable2, _super);
        function PromiseObservable2(promise, scheduler) {
          _super.call(this);
          this.promise = promise;
          this.scheduler = scheduler;
        }
        PromiseObservable2.create = function(promise, scheduler) {
          return new PromiseObservable2(promise, scheduler);
        };
        PromiseObservable2.prototype._subscribe = function(subscriber) {
          var _this = this;
          var promise = this.promise;
          var scheduler = this.scheduler;
          if (scheduler == null) {
            if (this._isScalar) {
              if (!subscriber.closed) {
                subscriber.next(this.value);
                subscriber.complete();
              }
            } else {
              promise.then(function(value) {
                _this.value = value;
                _this._isScalar = true;
                if (!subscriber.closed) {
                  subscriber.next(value);
                  subscriber.complete();
                }
              }, function(err) {
                if (!subscriber.closed) {
                  subscriber.error(err);
                }
              }).then(null, function(err) {
                root_1.root.setTimeout(function() {
                  throw err;
                });
              });
            }
          } else {
            if (this._isScalar) {
              if (!subscriber.closed) {
                return scheduler.schedule(dispatchNext, 0, { value: this.value, subscriber });
              }
            } else {
              promise.then(function(value) {
                _this.value = value;
                _this._isScalar = true;
                if (!subscriber.closed) {
                  subscriber.add(scheduler.schedule(dispatchNext, 0, { value, subscriber }));
                }
              }, function(err) {
                if (!subscriber.closed) {
                  subscriber.add(scheduler.schedule(dispatchError, 0, { err, subscriber }));
                }
              }).then(null, function(err) {
                root_1.root.setTimeout(function() {
                  throw err;
                });
              });
            }
          }
        };
        return PromiseObservable2;
      }(Observable_1.Observable);
      exports.PromiseObservable = PromiseObservable;
      function dispatchNext(arg) {
        var value = arg.value, subscriber = arg.subscriber;
        if (!subscriber.closed) {
          subscriber.next(value);
          subscriber.complete();
        }
      }
      function dispatchError(arg) {
        var err = arg.err, subscriber = arg.subscriber;
        if (!subscriber.closed) {
          subscriber.error(err);
        }
      }
    }
  });

  // ../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/observable/fromPromise.js
  var require_fromPromise = __commonJS({
    "../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/observable/fromPromise.js"(exports) {
      "use strict";
      var PromiseObservable_1 = require_PromiseObservable();
      exports.fromPromise = PromiseObservable_1.PromiseObservable.create;
    }
  });

  // ../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/add/observable/fromPromise.js
  var require_fromPromise2 = __commonJS({
    "../../node_modules/@graphistry/falcor-model-rxjs/node_modules/rxjs/add/observable/fromPromise.js"() {
      "use strict";
      var Observable_1 = require_Observable();
      var fromPromise_1 = require_fromPromise();
      Observable_1.Observable.fromPromise = fromPromise_1.fromPromise;
    }
  });

  // ../../node_modules/@graphistry/falcor/dist/falcor.all.min.js
  var require_falcor_all_min = __commonJS({
    "../../node_modules/@graphistry/falcor/dist/falcor.all.min.js"(exports, module) {
      (function(b, e) {
        typeof exports === "object" && typeof module === "object" ? module.exports = e() : typeof define === "function" && define.amd ? define("falcor", [], e) : typeof exports === "object" ? exports.falcor = e() : b.falcor = e();
      })(exports, function() {
        return function(b) {
          function e(d) {
            if (a[d])
              return a[d].exports;
            var f = a[d] = { i: d, l: false, exports: {} };
            b[d].call(f.exports, f, f.exports, e);
            f.l = true;
            return f.exports;
          }
          var a = {};
          e.m = b;
          e.c = a;
          e.i = function(a2) {
            return a2;
          };
          e.d = function(a2, f, c) {
            e.o(a2, f) || Object.defineProperty(a2, f, {
              configurable: false,
              enumerable: true,
              get: c
            });
          };
          e.n = function(a2) {
            var d = a2 && a2.__esModule ? function() {
              return a2["default"];
            } : function() {
              return a2;
            };
            e.d(d, "a", d);
            return d;
          };
          e.o = function(a2, f) {
            return Object.prototype.hasOwnProperty.call(a2, f);
          };
          e.p = "";
          return e(e.s = 107);
        }([
          function(b, e, a) {
            var d = a(59), f = a(34), c = a(60);
            b.exports = function(a2, b2) {
              a2 = a2.$expires;
              return a2 === void 0 || a2 === null || a2 === c ? false : a2 === f ? b2 : a2 < d();
            };
          },
          function(b, e, a) {
            var d = a(20);
            b.exports = function(a2) {
              for (var c, f = Object.keys(a2), b2 = {}, l = -1, p = f.length; ++l < p; )
                c = f[l], c === "$size" || d(c) || (b2[c] = a2[c]);
              return b2;
            };
          },
          function(b, e, a) {
            var d = a(54);
            b.exports = function(a2, c, n) {
              a2["f_invalidated"] || (a2["f_invalidated"] = true, c.push(a2), d(n, a2));
              return a2;
            };
          },
          function(b, e, a) {
            (function(a2) {
              function d(a3) {
                a3 ? (this["f_meta"] = a3["f_meta"]) || (this["f_meta"] = a3) : this["f_meta"] = {};
              }
              function c(a3) {
                return function() {
                  var c2 = this.length;
                  var d2 = c2;
                  var f;
                  if ((f = typeof c2) !== "number" && (!c2 || f !== "object" || c2.$type !== "atom" || typeof (d2 = c2.value) !== "number") || 0 > d2 || d2 !== (d2 | 0)) {
                    if (this.$__status === "resolved")
                      throw new RangeError("Invalid FalcorJSON length");
                    return [];
                  }
                  this.length = d2;
                  d2 = a3.apply(this, arguments);
                  this.length = c2;
                  return d2;
                };
              }
              function n(c2) {
                var d2 = c2, g = typeof d2, f = arguments.length;
                if (f === 0)
                  d2 = this;
                else if (g !== "string") {
                  if (!d2 || g !== "object")
                    return d2;
                } else {
                  if (f !== 1)
                    return d2;
                  d2 = this;
                }
                return d2 === a2 ? void 0 : d2;
              }
              function t() {
                return m(n.apply(this, arguments), t);
              }
              function l(a3, c2) {
                return JSON.stringify(m(n.call(this, this), m, a3 === true, false, c2 === true));
              }
              function p(a3) {
                var c2 = n.apply(this, arguments), d2, f, h = 0, u2 = m(c2, p, true, true);
                c2 && (d2 = c2["f_meta"]) && (h = d2.version);
                u2 && typeof u2 === "object" && (f = u2["f_meta"]) && (f.version = h);
                return u2;
              }
              function m(a3, c2, g, f, n2) {
                if (!a3 || typeof a3 !== "object")
                  return a3;
                var k, v;
                if (u(a3))
                  var h = a3;
                else {
                  var w = -1;
                  var m2 = Object.keys(a3);
                  var r = m2.length;
                  h = {};
                  f && (h.__proto__ = d.prototype);
                  if (g && (k = a3["f_meta"])) {
                    var p2 = k.$code, b2 = k.status, l2 = k.abs_path, t2 = k.deref_to, x2 = k.deref_from;
                    k = {};
                    p2 && (k.$code = p2);
                    l2 && (k.abs_path = l2);
                    t2 && (k.deref_to = t2);
                    x2 && (k.deref_from = x2);
                    n2 && b2 && (k.status = b2);
                    h["f_meta"] = k;
                    f && (k = {}, k.__proto__ = h, h = k);
                  }
                  for (; ++w < r; )
                    (v = m2[w]) !== "f_meta" && (h[v] = c2(a3[v], c2, g, f, n2));
                }
                return h;
              }
              var q = { length: true, toString: true, constructor: true, toLocaleString: true }, x = {
                toJSON: { enumerable: false, value: t },
                toProps: { enumerable: false, value: p },
                toString: { enumerable: false, value: l },
                toLocaleString: { enumerable: false, value: l },
                $__hash: { enumerable: false, get: function() {
                  var a3 = this["f_meta"];
                  return a3 && a3.$code || "";
                } },
                $__path: { enumerable: false, get: function() {
                  var a3 = this["f_meta"];
                  return a3 && a3.abs_path || [];
                } },
                $__status: { enumerable: false, get: function() {
                  var a3 = this["f_meta"];
                  return a3 && a3.status || "resolved";
                } },
                $__version: { enumerable: false, get: function() {
                  var a3 = this["f_meta"];
                  return a3 && a3.version || 0;
                } }
              };
              Object.defineProperties(d.prototype, Object.getOwnPropertyNames(Array.prototype).reduce(function(a3, d2) {
                if (!q.hasOwnProperty(d2)) {
                  var g = Array.prototype[d2];
                  typeof g === "function" && (a3[d2] = { value: c(g), writable: true, enumerable: false });
                }
                return a3;
              }, x));
              var u = Array.isArray;
              b.exports = d;
            }).call(e, a(35));
          },
          function(b, e, a) {
            e = a(5);
            b.exports = e("NullInPathError", function() {
              this.message = "`null` is not allowed in branch key positions.";
            });
          },
          function(b, e) {
            b.exports = function(a, d) {
              function f(a2) {
                this.message = a2;
                d && d.apply(this, arguments);
                Error.captureStackTrace ? Error.captureStackTrace(this, this.constructor) : this.stack = Error().stack;
              }
              f.prototype = Object.create(Error.prototype);
              f.prototype.name = a;
              f.prototype.constructor = f;
              f.is = function(c) {
                return c.name === a;
              };
              return f;
            };
          },
          function(b, e) {
            b.exports = function(a) {
              return a !== null && typeof a === "object";
            };
          },
          function(b, e, a) {
            b.exports = function(a2, f) {
              var c = f["f_refs_length"] || 0;
              f["f_ref" + c] = a2;
              f["f_refs_length"] = c + 1;
              a2["f_ref_index"] = c;
              a2["f_context"] = f;
            };
          },
          function(b, e) {
            b.exports = { $type: "atom" };
          },
          function(b, e, a) {
            var d = a(6);
            b.exports = function(a2) {
              return d(a2) && a2.$size || 0;
            };
          },
          function(b, e, a) {
            function d(a2, c) {
              var f = a2, b2, l = 0, p = c.length;
              if (0 < p) {
                do
                  for (f = f[c[l]]; f && (b2 = f.$type) === "ref"; )
                    f = d(a2, f.value);
                while (++l < p && f && !b2);
              }
              return f;
            }
            b.exports = d;
          },
          function(b, e, a) {
            var d = a(29), f = a(31);
            b.exports = function(a2, n, b2, l) {
              var c = a2, m;
              do
                0 < (c.$size = (c.$size || 0) - n) ? (m = c["f_parent"]) ? c["f_version"] !== l && f(c, l) : c["f_version"] = l : (m = c["f_parent"]) && d(c, m, c["f_key"], b2, l);
              while (c = m);
              return a2;
            };
          },
          function(b, e, a) {
            e = a(5);
            b.exports = e("InvalidKeySetError", function(a2, f) {
              this.mesage = "The KeySet " + JSON.stringify(f) + " in path " + JSON.stringify(a2) + " contains a KeySet. Keysets can only contain Keys or Ranges";
            });
          },
          function(b, e, a) {
            var d = a(60);
            b.exports = function(a2, c) {
              if (c.$expires !== d) {
                var f = a2["f_head"];
                if (!f)
                  a2["f_head"] = a2["f_tail"] = c;
                else if (f !== c) {
                  var b2 = c["f_prev"], l = c["f_next"];
                  l && (l["f_prev"] = b2);
                  b2 && (b2["f_next"] = l);
                  c["f_prev"] = void 0;
                  a2["f_head"] = c;
                  c["f_next"] = f;
                  f["f_prev"] = c;
                  c === a2["f_tail"] && (a2["f_tail"] = b2);
                }
              }
            };
          },
          function(b, e, a) {
            function d(a2, d2, b2) {
              typeof a2 === "function" || typeof d2 === "function" || typeof b2 === "function" ? (f.call(this, []), this.destination = { error: d2, onError: d2, next: a2, onNext: a2, complete: b2, onCompleted: b2 }) : (f.call(this, [], d2), this.parent = d2, this.destination = a2);
            }
            var f = a(15);
            b.exports = d;
            d.prototype = Object.create(f.prototype);
            d.prototype.next = d.prototype.onNext = function(a2) {
              var c = this.destination;
              if (c)
                if (c.onNext)
                  c.onNext(a2);
                else
                  c.next && c.next(a2);
            };
            d.prototype.error = d.prototype.onError = function(a2) {
              var c = false, d2 = this.destination;
              d2 && (d2.onError ? (c = true, d2.onError(a2)) : d2.error && (c = true, d2.error(a2)), this.dispose());
              if (!c)
                throw a2;
            };
            d.prototype.complete = d.prototype.onCompleted = function() {
              var a2 = this.destination;
              if (a2) {
                if (a2.onCompleted)
                  a2.onCompleted();
                else
                  a2.complete && a2.complete();
                this.dispose();
              }
            };
            d.prototype.dispose = d.prototype.unsubscribe = function() {
              this.destination = null;
              f.prototype.dispose.call(this);
            };
          },
          function(b, e) {
            function a(a2, f) {
              this.parent = f;
              this.subscriptions = a2 || [];
            }
            b.exports = a;
            a.prototype.add = function(a2) {
              return this.subscriptions.push(a2) && this || this;
            };
            a.prototype.remove = function(a2) {
              a2 = this.subscriptions.indexOf(a2);
              ~a2 && this.subscriptions.splice(a2, 1);
              return this;
            };
            a.prototype.dispose = a.prototype.unsubscribe = function() {
              for (var a2, f = this.subscriptions; f.length; )
                (a2 = f.pop()) && a2.dispose && a2.dispose();
              if (a2 = this.parent)
                this.parent = null, a2.remove && a2.remove(this);
            };
          },
          function(b, e, a) {
            var d = a(0), f = a(2), c = a(13);
            b.exports = function(a2, b2, l, p, m, q, x, u, h, w, g, k, r, B, v, y, C, D, e2, F, A, z, G) {
              var n = e2;
              if (b2)
                if (d(a2, v))
                  a2["f_invalidated"] || f(a2, B, r);
                else if (c(r, a2), a2.value === void 0)
                  n = false, e2 = D;
                else {
                  if (q)
                    return k && (u[m] = null), A(a2, b2, m, q, x, u, w, g, k, C, D, F);
                  return;
                }
              if (D)
                q && (x.hasValue = true);
              else if (!e2)
                return;
              return z(p, m, x, u, h, k, w, g, n, D, l, y, C, G, r);
            };
          },
          function(b, e, a) {
            var d = a(10);
            b.exports = function(a2, c) {
              c = c || a2._path;
              var f = a2._node;
              if (!f || f["f_parent"] === void 0 || f["f_invalidated"])
                a2._node = null, c.length === 0 ? f = a2._root.cache : (f = d(a2._root.cache, c), c === a2._path && (a2._node = f));
              return f;
            };
          },
          function(b, e, a) {
            function d(a2, n2, h, b2, g, k, m2, l2, v, y, p2, t2, e2, F, A, z, G, M) {
              var w = {}, u = n2 < a2.length - 1, r = a2[n2], B = q(r, w), x = t2.index;
              do {
                p2.depth = n2;
                f(h, b2, g, k, m2, l2, B, u, false, p2, t2, e2, F, A, z, G, M);
                p2[n2] = B;
                p2.index = n2;
                var C = c[0], D = c[1], E = c[4];
                E[E.index++] = B;
                C && (u ? d(a2, n2 + 1, h, D, C, k, c[3], c[2], v, y, p2, E, e2, F, A, z, G, M) : (v.push(p2.slice(0, p2.index + 1)), y.push(E.slice(0, E.index))));
                B = q(r, w);
                if (w.done)
                  break;
                t2.index = x;
              } while (1);
            }
            function f(a2, d2, h, b2, g, k, r, B, v, y, C, q2, e2, F, A, z, G) {
              var w = h;
              for (h = w.$type; h === "ref"; ) {
                a: {
                  g = a2;
                  C = b2;
                  h = k;
                  k = y;
                  d2 = q2;
                  v = e2;
                  var u = F, x = A, D = z, E = G, H = w, L = H.value, J = L.slice(0);
                  if (n(H, E)) {
                    t(H, v, u);
                    H = void 0;
                    var R = g;
                    w = C;
                    J.index = L.length;
                  } else {
                    var Q = 0, Y = H, S = L.length - 1;
                    R = H = g;
                    w = h = C;
                    do {
                      var X = L[Q], ba = Q < S;
                      J.index = Q;
                      f(g, R, H, C, w, h, X, ba, true, k, J, d2, v, u, x, D, E);
                      H = c[0];
                      J = c[4];
                      if (!H || typeof H !== "object") {
                        J.index = Q;
                        break a;
                      }
                      R = c[1];
                      h = c[2];
                      w = c[3];
                    } while (Q++ < S);
                    J.index = Q;
                    Y["f_context"] !== H && l(Y, H);
                  }
                  c[0] = H;
                  c[1] = R;
                  c[2] = h;
                  c[3] = w;
                  c[4] = J;
                }
                w = c[0];
                if (!w || typeof w !== "object")
                  return;
                d2 = c[1];
                k = c[2];
                g = c[3];
                C = c[4];
                h = w.$type;
              }
              if (h === void 0) {
                if (r == null) {
                  if (B)
                    throw new m();
                  w && (r = w["f_key"]);
                } else
                  d2 = w, g = k, w = d2[r], k = g && g[r];
                w = p(d2, w, k, r, y, C, q2, e2, F, A, z, G);
              }
              c[0] = w;
              c[1] = d2;
              c[2] = k;
              c[3] = g;
              c[4] = C;
            }
            var c = Array(5), n = a(0), t = a(2), l = a(7), p = a(81), m = a(4), q = a(23);
            b.exports = function(a2, f2, n2, w, g) {
              a2 = a2._root;
              for (var k = a2.expired, h = a2.version + 1, b2 = a2.cache, v = [], m2 = [], u = [], p2 = [], l2 = -1, t2 = f2.length; ++l2 < t2; ) {
                var q2 = f2[l2], x = q2.paths;
                q2 = q2.jsonGraph;
                for (var e2 = -1, M = x.length; ++e2 < M; ) {
                  var I = x[e2];
                  m2.index = 0;
                  d(I, 0, b2, b2, b2, q2, q2, q2, u, p2, v, m2, h, k, a2, w, n2, g);
                }
              }
              c[0] = void 0;
              c[1] = void 0;
              c[2] = void 0;
              c[3] = void 0;
              c[4] = void 0;
              return b2["f_version"] === h ? (a2.version = h, [u, p2, true]) : [u, p2, false];
            };
          },
          function(b, e, a) {
            function d(a2, w, g, k, b2, m2, v, u2, p2, l2, t2, x2, e2, z, G) {
              if (a2 && typeof a2 === "object" && !a2.$type) {
                var h = [];
                var r = 0;
                n(a2) && (h[r++] = "length");
                for (var y in a2)
                  q(y) || (h[r++] = y);
              } else
                h = void 0;
              if (h && h.length) {
                r = 0;
                y = h.length;
                var B = p2.index;
                do {
                  var C = h[r], D = a2[C], E = !(!D || typeof D !== "object") && !D.$type;
                  u2.depth = w;
                  f(g, k, b2, C, D, E, false, u2, p2, l2, t2, x2, e2, z, G);
                  u2[w] = C;
                  u2.index = w;
                  var A = c[0], F = c[1], Q = c[2];
                  Q[Q.index++] = C;
                  A && (E ? d(D, w + 1, g, F, A, m2, v, u2, Q, l2, t2, x2, e2, z, G) : (m2.push(u2.slice(0, u2.index + 1)), v.push(Q.slice(0, Q.index))));
                  if (++r >= y)
                    break;
                  p2.index = B;
                } while (1);
              }
            }
            function f(a2, d2, g, k, n2, b2, v, m2, q2, e2, E, F, A, z, G) {
              var h = g;
              for (g = h.$type; g === "ref"; ) {
                a: {
                  q2 = n2;
                  g = a2;
                  d2 = m2;
                  var w = e2, r = E, y = F, B = A, C = z, D = G, J = h, R = J.value, Q = R.slice(0);
                  if (t(J, D))
                    l(J, r, y), J = void 0, h = g, Q.index = R.length;
                  else {
                    var Y = J;
                    J = J["f_context"];
                    if (J != null)
                      h = J["f_parent"] || g, Q.index = R.length;
                    else {
                      var S = 0, X = R.length - 1;
                      Q.index = S;
                      h = J = g;
                      do {
                        f(g, h, J, R[S], q2, S < X, true, d2, Q, w, r, y, B, C, D);
                        J = c[0];
                        Q = c[2];
                        if (!J || typeof J !== "object") {
                          Q.index = S;
                          break a;
                        }
                        h = c[1];
                      } while (S++ < X);
                      Q.index = S;
                      Y["f_context"] !== J && p(Y, J);
                    }
                  }
                  c[0] = J;
                  c[1] = h;
                  c[2] = Q;
                }
                h = c[0];
                if (!h || typeof h !== "object")
                  return;
                d2 = c[1];
                q2 = c[2];
                g = h && h.$type;
              }
              if (!b2 || g === void 0) {
                if (k == null) {
                  if (b2)
                    throw new x();
                  h && (k = h["f_key"]);
                } else
                  d2 = h, h = d2[k];
                h = u(d2, h, k, n2, b2, v, m2, q2, e2, E, F, A, z, G);
              }
              c[0] = h;
              c[1] = d2;
              c[2] = q2;
            }
            var c = Array(3), n = Array.isArray, t = a(0), l = a(2), p = a(7), m = a(10), q = a(33), x = a(4), u = a(48);
            b.exports = function(a2, f2, g, k, n2) {
              var h = a2._root, v = h.expired, b2 = h.version + 1;
              a2 = a2._path;
              var w = h.cache, u2 = m(w, a2);
              if (!u2)
                return [[], [], false];
              for (var p2 = u2["f_parent"] || w, l2 = [], r = [], q2 = [], t2 = a2.length, x2 = -1, e2 = f2.length; ++x2 < e2; ) {
                var N = f2[x2], K = a2.slice(0);
                K.index = t2;
                d(N.json, 0, w, p2, u2, r, q2, l2, K, b2, v, h, k, g, n2);
              }
              c[0] = void 0;
              c[1] = void 0;
              c[2] = void 0;
              return w["f_version"] === b2 ? (h.version = b2, [r, q2, true]) : [r, q2, false];
            };
          },
          function(b, e, a) {
            e = a(92);
            e = new RegExp("^" + e, "i", "g");
            b.exports = e.test.bind(e);
          },
          function(b, e) {
            function a(d, f, c) {
              c = c || [];
              f = f || [];
              if (!d)
                return f;
              for (var n = [], b2 = d.$keys, l = b2.length, p = -1; ++p < l; ) {
                var m = d[p], q = b2[p];
                m && typeof m === "object" ? a(m, f, c.concat([q])) : n.push(q);
              }
              n.length === 1 ? f.push(c.concat(n)) : 1 < n.length && f.push(c.concat([n]));
              return f;
            }
            b.exports = a;
          },
          function(b, e) {
            b.exports = function(a) {
              for (var d = 5381, f = a.length; f; )
                d = 33 * d ^ a.charCodeAt(--f);
              return d >>> 0;
            };
          },
          function(b, e) {
            function a(a2, c) {
              var d2 = c.from = a2.from || 0;
              a2 = c.to = a2.to || typeof a2.length === "number" && c.from + a2.length - 1 || 0;
              c.rangeOffset = c.from;
              c.loaded = true;
              d2 > a2 && (c.empty = true);
            }
            var d = Array.isArray;
            b.exports = function(f, c) {
              if (c.isArray === void 0) {
                c.done = false;
                var n = c.isObject = !(!f || typeof f !== "object");
                c.isArray = n && d(f);
                c.arrayOffset = 0;
              }
              if (c.isArray) {
                var b2;
                do {
                  c.loaded && c.rangeOffset > c.to && (++c.arrayOffset, c.loaded = false);
                  if (c.arrayOffset >= f.length) {
                    c.done = true;
                    break;
                  }
                  n = f[c.arrayOffset];
                  typeof n === "object" ? (c.loaded || a(n, c), c.empty || (b2 = c.rangeOffset++)) : (++c.arrayOffset, b2 = n);
                } while (b2 === void 0);
                return b2;
              }
              if (c.isObject) {
                c.loaded || a(f, c);
                if (c.rangeOffset > c.to) {
                  c.done = true;
                  return;
                }
                return c.rangeOffset++;
              }
              c.done = true;
              return f;
            };
          },
          function(b, e, a) {
            b.exports = a(40);
          },
          function(b, e, a) {
            b.exports = a(43);
          },
          function(b, e) {
            b.exports = function(a, d, f, c, n) {
              var b2 = 0;
              var l = c.jsonGraph;
              l || (c.jsonGraph = l = {});
              do {
                c = d[b2++];
                if (b2 >= f) {
                  l = l[c] = n !== true ? a : l[c] || {};
                  break;
                }
                l = l[c] || (l[c] = {});
              } while (1);
              return l;
            };
          },
          function(b, e) {
            var a = Array.isArray;
            b.exports = function(d, f, c, n, b2, l, p, m, q, x, u, h, w, g, k) {
              if (q || x) {
                for (var r, B = -1, v = (l = b2 - f) && Array(l) || void 0; ++B < l; ) {
                  r = d[B + f];
                  var y = r;
                  if (typeof y !== "object" || y === null)
                    y = false;
                  else if (a(y))
                    y = y.length === 0;
                  else {
                    var t = y.to, e2 = y.from || 0;
                    typeof t !== "number" && (t = e2 + (y.length || 0));
                    y = e2 >= t;
                  }
                  if (y)
                    return;
                  v[B] = r;
                }
                var E;
                d = r === null;
                r = q;
                if (q) {
                  y = b2;
                  t = n;
                  var F = c.requested || (c.requested = []);
                } else
                  f = m, t = p, y = m + l - Number(d);
                do {
                  if (l < b2 || !r) {
                    n = -1;
                    B = f;
                    for (E = Array(y); ++n < B; )
                      E[n] = t[n];
                    for (B = -1; n < y; )
                      E[n++] = v[++B];
                  }
                  if (r = !r) {
                    q && (F[F.length] = E);
                    break;
                  }
                  F[F.length] = E || v;
                  f = m;
                  t = p;
                  F = c.missing || (c.missing = []);
                  y = m + l - Number(d);
                } while (1);
                if (x)
                  return g(u, E, f, y, h, w, k, q);
              }
            };
          },
          function(b, e, a) {
            function d(a2, n2, g, k, b2, m2, v, l2, q2) {
              var h = {}, w = n2 < a2.length - 1, r = a2[n2], y = u(r, h);
              do {
                f(g, k, b2, y, w, false, m2, v, l2, q2);
                y = c[0];
                var B = c[1];
                y && (w ? d(a2, n2 + 1, g, B, y, m2, v, l2, q2) : x(y, p(y), l2, m2));
                y = u(r, h);
              } while (!h.done);
            }
            function f(a2, d2, g, k, b2, u2, v, p2, q2, x2) {
              var h = g;
              for (g = h.$type; g === "ref"; ) {
                a: {
                  d2 = a2;
                  g = v;
                  u2 = p2;
                  var w = q2, r = x2;
                  if (n(h, r))
                    t(h, u2, w), c[0] = void 0, c[1] = d2;
                  else {
                    l(w, h);
                    var y = h, B = h.value;
                    h = h["f_context"];
                    if (h != null)
                      var e2 = h["f_parent"] || d2;
                    else {
                      var C = 0, D = B.length - 1;
                      e2 = h = d2;
                      do {
                        f(d2, e2, h, B[C], C < D, true, g, u2, w, r);
                        h = c[0];
                        if (!h && typeof h !== "object")
                          break a;
                        e2 = c[1];
                      } while (C++ < D);
                      y["f_context"] !== h && m(y, h);
                    }
                    c[0] = h;
                    c[1] = e2;
                  }
                }
                h = c[0];
                if (!h && typeof h !== "object")
                  return;
                d2 = c[1];
                g = h.$type;
              }
              if (g === void 0)
                if (k == null) {
                  if (b2)
                    throw Error("`null` is not allowed in branch key positions.");
                } else
                  d2 = h, h = d2[k];
              c[0] = h;
              c[1] = d2;
            }
            var c = Array(2), n = a(0), t = a(2), l = a(13), p = a(9), m = a(7), q = a(17), x = a(11), u = a(23);
            b.exports = function(a2, f2, g) {
              var k = a2._root, n2 = k.expired, h = k.version + 1, b2 = k.cache;
              a2 = q(a2);
              if (!a2)
                return false;
              for (var u2 = -1, m2 = f2.length, w = a2["f_parent"] || b2; ++u2 < m2; )
                d(f2[u2], 0, b2, w, a2, h, n2, k, g);
              c[0] = void 0;
              c[1] = void 0;
              return b2["f_version"] === h ? (k.version = h, true) : false;
            };
          },
          function(b, e, a) {
            function d(a2, b2, q, x, u) {
              if (a2 && typeof a2 === "object") {
                var h = a2.$type;
                if (h === void 0)
                  for (var m in a2)
                    c(m) || d(a2[m], a2, m, x, u);
                else
                  h === "ref" && t(a2), f(x, a2);
                n(l(a2, u));
                b2[q] = a2["f_parent"] = void 0;
                return true;
              }
              return false;
            }
            var f = a(54), c = a(33), n = a(84), t = a(85), l = a(31);
            b.exports = d;
          },
          function(b, e, a) {
            function d(a2, n2, b2, g, k, m2, l2, v, p2, x2, t2, e2, F, A, z, G) {
              var h = {}, u = b2 < n2.length - 1, w = n2[b2], r = q(w, h), y = x2.index;
              do {
                p2.depth = b2;
                p2[b2] = r;
                p2.index = b2;
                f(g, k, m2, r, a2, u, false, p2, x2, t2, e2, F, A, z, G);
                p2[b2] = r;
                p2.index = b2;
                var B = c[0], C = c[1], D = c[2];
                D[D.index++] = r;
                B && (u ? d(a2, n2, b2 + 1, g, C, B, l2, v, p2, D, t2, e2, F, A, z, G) : (l2.push(p2.slice(0, p2.index + 1)), v.push(D.slice(0, D.index))));
                r = q(w, h);
                if (h.done)
                  break;
                x2.index = y;
              } while (1);
            }
            function f(a2, d2, b2, g, k, p2, q2, v, y, e2, D, E, F, A, z) {
              var h = b2;
              for (b2 = h.$type; b2 === "ref"; ) {
                a: {
                  y = k;
                  b2 = a2;
                  d2 = v;
                  var u = e2, r = D, w = E, B = F, C = A, H = z, L = h, J = L.value, R = J.slice(0);
                  if (n(L, H))
                    t(L, r, w), L = void 0, h = b2, R.index = J.length;
                  else {
                    var Q = L;
                    L = L["f_context"];
                    if (L != null)
                      h = L["f_parent"] || b2, R.index = J.length;
                    else {
                      var Y = 0, S = J.length - 1;
                      h = L = b2;
                      do {
                        var X = J[Y], ba = Y < S;
                        R.index = Y;
                        f(b2, h, L, X, y, ba, true, d2, R, u, r, w, B, C, H);
                        L = c[0];
                        R = c[2];
                        if (!L || typeof L !== "object") {
                          R.index = Y;
                          break a;
                        }
                        h = c[1];
                      } while (Y++ < S);
                      R.index = Y;
                      Q["f_context"] !== L && l(Q, L);
                    }
                  }
                  c[0] = L;
                  c[1] = h;
                  c[2] = R;
                }
                h = c[0];
                if (!h || typeof h !== "object")
                  return;
                d2 = c[1];
                y = c[2];
                b2 = h.$type;
              }
              if (!p2 || b2 === void 0) {
                if (g == null) {
                  if (p2)
                    throw new m();
                  h && (g = h["f_key"]);
                } else
                  d2 = h, h = d2[g];
                h = x(d2, h, g, k, p2, q2, v, y, e2, D, E, F, A, z);
              }
              c[0] = h;
              c[1] = d2;
              c[2] = y;
            }
            var c = Array(3), n = a(0), t = a(2), l = a(7), p = a(10), m = a(4), q = a(23), x = a(48);
            b.exports = function(a2, f2, b2, g, k) {
              var n2 = a2._root, h = n2.expired, v = n2.version + 1;
              a2 = a2._path;
              var m2 = n2.cache, u = p(m2, a2);
              if (!u)
                return [[], [], false];
              for (var l2 = u["f_parent"] || m2, w = [], q2 = [], x2 = [], e2 = a2.length, t2 = -1, M = f2.length; ++t2 < M; ) {
                var I = f2[t2], N = I.path;
                I = I.value;
                var K = a2.slice(0);
                K.index = e2;
                d(I, N, 0, m2, l2, u, q2, x2, w, K, v, h, n2, g, b2, k);
              }
              c[0] = void 0;
              c[1] = void 0;
              c[2] = void 0;
              return m2["f_version"] === v ? (n2.version = v, [q2, x2, true]) : [q2, x2, false];
            };
          },
          function(b, e, a) {
            b.exports = function(a2, f) {
              var c = a2, d = [], b2 = 0;
              do {
                var l = -1;
                var p = c["f_parent"];
                c["f_version"] = f;
                var m = c["f_refs_length"] || 0;
                do
                  if (p && p["f_version"] !== f && (d[b2++] = p), ++l < m)
                    p = c["f_ref" + l];
                  else
                    break;
                while (1);
              } while (c = d[--b2]);
              return a2;
            };
          },
          function(b, e, a) {
            var d = a(6);
            b.exports = function(a2) {
              return d(a2) && a2.$timestamp || void 0;
            };
          },
          function(b, e, a) {
            b.exports = function(a2) {
              return a2 && a2[0] === "$" || d(a2);
            };
            var d = a(20);
          },
          function(b, e) {
            b.exports = 0;
          },
          function(b, e) {
            e = function() {
              return this;
            }();
            try {
              e = e || Function("return this")() || (0, eval)("this");
            } catch (a) {
              typeof window === "object" && (e = window);
            }
            b.exports = e;
          },
          function(b, e, a) {
            var d = a(39), f = a(37), c = a(38);
            b.exports = function(a2) {
              return d(c(f(a2)));
            };
          },
          function(b, e, a) {
            function d(a2, c2) {
              var d2 = c2.length;
              d2 = a2[d2] || (a2[d2] = []);
              d2[d2.length] = c2;
              return a2;
            }
            var f = Array.isArray, c = a(21);
            b.exports = function(a2, b2) {
              b2 && typeof b2 === "object" || (b2 = {});
              if (a2)
                !f(a2) && f(a2.$keys) && (a2 = c(a2));
              else
                return b2;
              return a2.reduce(d, b2);
            };
          },
          function(b, e, a) {
            var d = a(65);
            b.exports = function(a2, c) {
              var f = Object.keys(a2), b2 = -1, l = f.length, p = c;
              for (p && typeof p === "object" || (p = {}); ++b2 < l; )
                c = f[b2], p[c] = d(a2[c], p[c]);
              return p;
            };
          },
          function(b, e, a) {
            function d(a2, f2, b2) {
              var h = /* @__PURE__ */ Object.create(null), g = "" + m("" + f2), k = [], u = -1, p2 = 0, v = [], l2 = 0, q2;
              var e2 = [];
              var x = -1;
              if (f2 < b2 - 1) {
                for (q2 = c(a2, e2); ++x < q2; ) {
                  var t2 = e2[x];
                  var A = d(a2[t2], f2 + 1, b2);
                  var z = A.code;
                  h[z] ? A = h[z] : (k[p2++] = z, A = h[z] = { keys: [], sets: A.sets });
                  g = "" + m(g + t2 + z);
                  n(t2) && A.keys.push(parseInt(t2, 10)) || A.keys.push(t2);
                }
                for (; ++u < p2; )
                  if (t2 = k[u], A = h[t2], e2 = A.keys, q2 = e2.length, 0 < q2)
                    for (a2 = A.sets, f2 = -1, b2 = a2.length, x = e2[0]; ++f2 < b2; ) {
                      t2 = a2[f2];
                      A = -1;
                      z = t2.length;
                      var G = Array(z + 1);
                      for (G[0] = 1 < q2 && e2 || x; ++A < z; )
                        G[A + 1] = t2[A];
                      v[l2++] = G;
                    }
              } else
                for (q2 = c(a2, e2), 1 < q2 ? v[l2++] = [e2] : v[l2++] = e2; ++x < q2; )
                  g = "" + m(g + e2[x]);
              return { code: g, sets: v };
            }
            function f(a2, c2) {
              return a2 - c2;
            }
            function c(a2, c2, d2) {
              var f2 = 0;
              if (a2 === q)
                c2[f2++] = null;
              else {
                for (var g in a2)
                  c2[f2++] = g;
                1 < f2 && c2.sort(d2);
              }
              return f2;
            }
            function n(a2) {
              var c2 = a2, d2 = typeof a2;
              if (d2 === "string") {
                c2 = a2.length;
                if (c2 === 0 || 17 < c2 || !p.test(a2))
                  return false;
                if (16 > c2)
                  return true;
                c2 = +a2;
              } else if (d2 !== "number")
                return false;
              return c2 % 1 === 0 && 9007199254740991 >= l(c2);
            }
            var t = Array.isArray, l = Math.abs, p = /^(0|(\-?[1-9][0-9]*))$/, m = a(22), q = a(8);
            b.exports = function(a2) {
              var c2, b2 = [], m2 = 0, g;
              for (g in a2) {
                var k;
                if (k = n(g))
                  k = c2 = a2[g], k = k !== null && typeof k === "object";
                if (k) {
                  k = d(c2, 0, parseInt(g, 10)).sets;
                  for (var p2 = -1, l2 = k.length; ++p2 < l2; ) {
                    for (var v = m2++, q2 = k[p2], e2 = -1, x = q2.length; ++e2 < x; ) {
                      var E = q2[e2];
                      if (t(E)) {
                        var F = q2, A = e2;
                        for (var z = -1, G = E.length - 1, M = 0 < G; ++z <= G; ) {
                          var I = E[z];
                          if (!n(I)) {
                            M = false;
                            break;
                          }
                          E[z] = parseInt(I, 10);
                        }
                        M === true && (E.sort(f), z = E[0], M = E[G], M - z <= G && (E = { from: z, to: M }));
                        F[A] = E;
                      }
                    }
                    b2[v] = q2;
                  }
                }
              }
              return b2;
            };
            b.exports._isSafeNumber = n;
          },
          function(b, e, a) {
            var d = Array.isArray, f = a(73), c = a(72), n = a(17), t = a(90), l = a(64), p = a(62);
            b.exports = function(a2, b2, e2, u, h) {
              var m, g = b2, k;
              b2 = a2._path;
              var r = a2._root, q = r.cache, v = b2 && b2.length || 0;
              if (v) {
                if ((m = n(a2)) && m.$type)
                  return { error: new t(b2, b2) };
                var y = [];
                for (k = 0; k < v; ++k)
                  y[k] = b2[k];
                k = a2._referenceContainer;
              } else
                m = q, y = [];
              var x = [];
              var D = false;
              u = e2 && e2.json;
              var E = a2._boxed, F = r.expired;
              var A = a2._recycleJSON;
              var z = !!a2._source, G = r.branchSelector, M = e2 && a2._materialized, I = a2._treatErrorsAsValues, N = a2._allowFromWhenceYouCame;
              a2 = { args: null, data: e2, hasValue: false, relative: null, requested: null, missing: null };
              var K = 0, P = g.length;
              if (0 < P) {
                if (A) {
                  D = true;
                  if (1 < P && h || d(g[0]))
                    g = [p(l(g, {}))];
                  P = 1;
                }
                do {
                  var H = g[K];
                  D ? A = c(q, m, u, H, 0, e2, a2, x, y, v, false, k, r, F, h, G, E, M, z, I, N) : (A = H.length, A = f(q, m, u, H, 0, e2, a2, x, A, y, v, false, k, r, F, h, G, E, M, z, I, N));
                  u = A[0];
                  A[0] = void 0;
                  A[1] = void 0;
                } while (++K < P);
              }
              h = a2.requested;
              a2.args = D && g || h;
              if (h && h.length && (a2.relative = a2.args, v)) {
                g = [];
                k = 0;
                for (v = h.length; k < v; ++k)
                  g[k] = b2.concat(h[k]);
                a2.requested = g;
              }
              a2.hasValue && (e2.json = u);
              return a2;
            };
          },
          function(b, e, a) {
            var d = Array(3), f = a(13), c = a(0), n = a(7), t = a(52);
            b.exports = function(a2, b2, m, q) {
              f(m, b2);
              var p, l = 0, h = a2, e2 = b2.value, g = e2, k = e2.length;
              do {
                if (l === 0 && (p = b2["f_context"]) !== void 0)
                  h = p, l = k;
                else {
                  var r = e2[l++];
                  if ((h = h[r]) === void 0)
                    break;
                }
                if (l === k) {
                  r = h.$type;
                  if (r !== void 0 && c(h, q))
                    break;
                  else {
                    if (h === b2)
                      throw new t(e2);
                    h !== p && n(b2, h);
                  }
                  if (r === "ref")
                    f(m, h), l = 0, b2 = h, h = a2, e2 = g = b2.value, k = e2.length;
                  else
                    break;
                } else if (h.$type !== void 0)
                  break;
              } while (1);
              l < k && h !== void 0 && (k = l);
              l = -1;
              for (e2 = Array(k); ++l < k; )
                e2[l] = g[l];
              d[0] = h;
              d[1] = e2;
              d[2] = b2;
              return d;
            };
          },
          function(b, e, a) {
            var d = a(1), f = a(71);
            b.exports = function(a2, b2, e2, l, p, m, q, x, u, h, w, g) {
              if (b2 === "error" && !g)
                return f(a2, e2, p, m, u, h);
              p.hasValue = true;
              return h ? d(a2) : a2.value;
            };
          },
          function(b, e, a) {
            var d = a(76), f = a(88);
            b.exports = function(a2, b2, e2, l, p) {
              var c = a2._path;
              l = a2._root;
              var n = c && c.length || 0;
              if (n)
                return { error: new f() };
              var t = [];
              var u = c = l.cache;
              var h = [];
              for (var w = a2._boxed, g = l.expired, k = a2._materialized, r = !!a2._source, B = -1, v = b2.length, y = a2._treatErrorsAsValues, C = { args: null, data: e2, paths: null, relative: null, requested: null, jsonGraph: null }; ++B < v; ) {
                var D = b2[B];
                a2 = D.length;
                d(u, c, D, 0, e2, C, h, a2, t, n, false, l, g, p, w, k, r, y);
              }
              C.args = C.relative = C.requested;
              return C;
            };
          },
          function(b, e, a) {
            function d(a2, b2, e2, x, u, h, w, g) {
              if (e2 === x)
                return h ? c(l) : void 0;
              var k, m = e2 + 1, p = -1, v = 0;
              var q = b2[e2];
              a2 && typeof a2 === "object" ? ((k = a2["f_meta"]) || (a2["f_meta"] = k = {}), k.status = g ? "pending" : "resolved", k.version = w.version, k.abs_path = b2.slice(0, e2)) : (a2 = {}, a2.__proto__ = n.prototype, a2["f_meta"] = k = {}, k.status = g ? "pending" : "resolved", k.version = w.version, k.abs_path = b2.slice(0, e2), u && (a2 = u(a2)));
              a:
                do {
                  if (typeof q !== "object")
                    e2 = q, g = void 0, q = false;
                  else if (f(q)) {
                    if (C !== void 0)
                      throw new t(b2, C);
                    p = 0;
                    var C = q;
                    v = q.length;
                    if (v === 0)
                      break a;
                    q = C[p];
                    continue a;
                  } else {
                    g = q.to;
                    e2 = q.from || 0;
                    typeof g !== "number" && (g = e2 + (q.length || 0) - 1);
                    if (0 > g - e2)
                      break a;
                    q = true;
                  }
                  do
                    a2[e2] = d(a2[e2], b2, m, x, u, h, w);
                  while (q && ++e2 <= g);
                  if (++p === v)
                    break a;
                  q = C[p];
                } while (1);
              return a2;
            }
            var f = Array.isArray, c = a(1), n = a(3);
            a(4);
            var t = a(12), l = a(8);
            b.exports = d;
          },
          function(b, e, a) {
            var d = Array.isArray, f = a(102), c = a(57), n = a(58);
            b.exports = function(a2) {
              for (var b2 = [], e2 = -1, m = a2.length, q, t, u, h; ++e2 < m; )
                u = a2[e2], d(u) ? (u = { path: u }, h = "PathValues") : f(u) ? h = "PathValues" : n(u) ? h = "JSONGraphs" : c(u) && (h = "PathMaps"), t !== h && (t = h, b2.push(q = { arguments: [], inputType: h })), q.arguments.push(u);
              return b2;
            };
          },
          function(b, e, a) {
            b.exports = function(a2, b2, c, n, e2) {
              a2["f_key"] = c;
              a2["f_parent"] = b2;
              n !== void 0 && (a2["f_version"] = n);
              a2["f_abs_path"] || (a2["f_abs_path"] = e2.slice(0, e2.index).concat(c));
              return b2[c] = a2;
            };
          },
          function(b, e, a) {
            function d(a2, b2, g, k, n2, e2, v, l2, m2, q2) {
              if (a2 && typeof a2 === "object" && !a2.$type) {
                for (var h in a2)
                  if (!x(h)) {
                    var r = a2[h], w = !(!r || typeof r !== "object") && !r.$type;
                    f(g, k, n2, h, r, w, false, e2, v, l2, m2, q2);
                    var t2 = c[0], y = c[1];
                    t2 && (w ? d(r, b2 + 1, g, y, t2, e2, v, l2, m2, q2) : u(t2, p(t2), l2, e2));
                  }
              }
            }
            function f(a2, d2, b2, k, e2, p2, v, q2, u2, x2, E, F) {
              var g = b2;
              for (b2 = g.$type; b2 === "ref"; ) {
                a: {
                  d2 = e2;
                  b2 = a2;
                  v = q2;
                  var h = u2, r = x2, w = E, y = F;
                  if (n(g, y))
                    t(g, h, r), c[0] = void 0, c[1] = b2;
                  else {
                    l(r, g);
                    var B = g, C = g.value;
                    g = g["f_context"];
                    if (g != null)
                      var D = g["f_parent"] || b2;
                    else {
                      var H = 0, L = C.length - 1;
                      D = g = b2;
                      do {
                        f(b2, D, g, C[H], d2, H < L, true, v, h, r, w, y);
                        g = c[0];
                        if (!g && typeof g !== "object")
                          break a;
                        D = c[1];
                      } while (H++ < L);
                      B["f_context"] !== g && m(B, g);
                    }
                    c[0] = g;
                    c[1] = D;
                  }
                }
                g = c[0];
                if (!g && typeof g !== "object")
                  return;
                d2 = c[1];
                b2 = g.$type;
              }
              if (b2 === void 0)
                if (k == null) {
                  if (p2)
                    throw Error("`null` is not allowed in branch key positions.");
                } else
                  d2 = g, g = d2[k];
              c[0] = g;
              c[1] = d2;
            }
            var c = Array(2), n = a(0), t = a(2), l = a(13), p = a(9), m = a(7), q = a(17), x = a(33), u = a(11);
            b.exports = function(a2, b2, g) {
              var f2 = a2._root, n2 = f2.expired, h = f2.version + 1, v = f2._comparator, e2 = f2.cache;
              a2 = q(a2);
              if (!a2)
                return false;
              for (var l2 = -1, m2 = a2["f_parent"] || e2, p2 = b2.length; ++l2 < p2; )
                d(b2[l2].json, 0, e2, m2, a2, h, n2, f2, v, g);
              c[0] = void 0;
              c[1] = void 0;
              return e2["f_version"] === h ? (f2.version = h, true) : false;
            };
          },
          function(b, e, a) {
            var d = a(34), f = a(101), c = a(9), n = a(32), t = a(51), l = a(0), p = a(2), m = a(46), q = a(50), x = a(49), u = a(11);
            a(29);
            b.exports = function(a2, b2, g, k, e2, B, v, y, C, D, E, F, A, z) {
              z = f(b2, B);
              if (e2 || B) {
                if (z && l(b2, true) && (p(b2, D, E), z = b2.$expires === d ? z : "expired"), z && z !== "ref" || !b2 || typeof b2 !== "object")
                  b2 = q(b2, {}, a2, g, E, C), b2 = m(b2, a2, g, C, y);
              } else
                e2 = f(k), (z || e2) && (F ? 3 > F.length ? F(b2, k) : F(b2, k, y.slice(0, y.index)) : n(k) < n(b2) !== false) || (A && e2 === "error" && (k = A(x(v, g), k)), v = c(b2) - c(k = t(k, e2, e2 ? k.value : k)), b2 = q(b2, k, a2, g, E, C), a2 = u(a2, v, E, C), b2 = m(b2, a2, g, C, y));
              return b2;
            };
          },
          function(b, e) {
            b.exports = function(a, d) {
              a = a.slice(0, a.depth);
              a[a.length] = d;
              return a;
            };
          },
          function(b, e, a) {
            var d = a(83), f = a(29), c = a(31);
            b.exports = function(a2, b2, e2, p, m, q) {
              if (a2 === b2)
                return a2;
              a2 && typeof a2 === "object" && (d(a2, b2), f(a2, e2, p, m), c(b2, q));
              return e2[p] = b2;
            };
          },
          function(b, e, a) {
            var d = Array.isArray, f = a(59), c = a(99), n = a(9), t = a(100), l = a(34);
            b.exports = function(a2, b2, e2) {
              var m = 0;
              if (b2) {
                var p = a2["f_wrapped_value"];
                a2 = c(a2);
                m = n(a2);
                a2.$type = b2;
                a2["f_prev"] = void 0;
                a2["f_next"] = void 0;
                a2["f_wrapped_value"] = p || false;
              } else
                a2 = { $type: "atom", value: e2, "f_prev": void 0, "f_next": void 0, "f_wrapped_value": true };
              if (e2 == null)
                m = 51;
              else if (m == null || 0 >= m)
                switch (typeof e2) {
                  case "object":
                    m = d(e2) ? 50 + e2.length : 51;
                    break;
                  case "string":
                    m = 50 + e2.length;
                    break;
                  default:
                    m = 51;
                }
              b2 = t(a2);
              typeof b2 === "number" && b2 < l && (a2.$expires = f() + -1 * b2);
              a2.$size = m;
              return a2;
            };
          },
          function(b, e, a) {
            e = a(5);
            b.exports = e("CircularReferenceError", function(a2) {
              this.message = "Encountered circular reference " + JSON.stringify(a2);
            });
          },
          function(b, e, a) {
            e = a(5);
            b.exports = e("InvalidSourceError", function(a2) {
              this.message = "An exception was thrown when making a request:\n	" + a2;
            });
          },
          function(b, e, a) {
            b.exports = function(a2, b2) {
              var c = b2["f_prev"], d = b2["f_next"];
              d && (d["f_prev"] = c);
              c && (c["f_next"] = d);
              b2["f_prev"] = b2["f_next"] = void 0;
              b2 === a2["f_head"] && (a2["f_head"] = d);
              b2 === a2["f_tail"] && (a2["f_tail"] = c);
            };
          },
          function(b, e, a) {
            (function(d) {
              function f(a2) {
                if (a2)
                  switch (typeof a2) {
                    case "object":
                      this.source = a2;
                      break;
                    case "function":
                      this.source = { subscribe: a2 };
                  }
              }
              var c = a(14), n = a(15), e2 = a(103).default;
              b.exports = f;
              f.prototype[e2] = function() {
                return this;
              };
              f.prototype.operator = function(a2) {
                return this.subscribe(a2);
              };
              f.prototype.subscribe = function(a2, d2, b2) {
                return new n([this.operator.call(this.source, a2 instanceof c ? a2 : new c(a2, d2, b2))]);
              };
              f.prototype.then = function(a2, c2) {
                var b2 = this;
                this._promise || (this._promise = new d.Promise(function(a3, c3) {
                  var d2 = [], f2 = false;
                  b2.subscribe({ next: function(a4) {
                    d2[d2.length] = a4;
                  }, error: function(a4) {
                    f2 = true;
                    c3(a4);
                  }, complete: function() {
                    !f2 && a3(1 >= d2.length ? d2[0] : d2);
                  } });
                }));
                return this._promise.then(a2, c2);
              };
            }).call(e, a(35));
          },
          function(b, e) {
            function a() {
            }
            var d = { dispose: function() {
            }, unsubscribe: function() {
            } };
            a.prototype.schedule = function(a2) {
              a2();
              return d;
            };
            b.exports = a;
          },
          function(b, e, a) {
            var d = a(6);
            b.exports = function(a2) {
              return d(a2) && "json" in a2;
            };
          },
          function(b, e, a) {
            var d = Array.isArray, f = a(6);
            b.exports = function(a2) {
              return f(a2) && d(a2.paths) && (f(a2.jsonGraph) || f(a2.jsong) || f(a2.json) || f(a2.values) || f(a2.value));
            };
          },
          function(b, e) {
            b.exports = Date.now;
          },
          function(b, e) {
            b.exports = 1;
          },
          function(b, e, a) {
            function d(a2) {
              if (!(this instanceof f))
                return new f(a2);
              f.call(this, a2);
            }
            var f = a(66);
            e = a(3);
            d.prototype = Object.create(f.prototype);
            d.Model = f;
            d.FalcorJSON = e;
            d.toProps = e.prototype.toProps;
            b.exports = d;
          },
          function(b, e, a) {
            function d(a2) {
              if (a2 !== void 0) {
                for (var c = "", b2 = a2.$keys, e2 = -1, p = b2.length; ++e2 < p; ) {
                  var m = b2[e2];
                  if (m === null)
                    c = "" + f("" + c + "null");
                  else {
                    typeof m === "object" && (m = "[" + m.from + ".." + (m.from + m.length - 1) + "]");
                    var q = d(a2[e2]);
                    c = q === void 0 ? "" + f("" + c + m) : "" + f("" + c + m + q.$code);
                  }
                }
                a2.$code = c;
                return a2;
              }
            }
            var f = a(22);
            b.exports = d;
          },
          function(b, e, a) {
            function d(a2, b2, e2, p) {
              if (e2 === p)
                return true;
              var n = -1, l = 0, t = e2 + 1;
              var u = b2[e2];
              if (u === null)
                return a2 === c;
              a:
                do {
                  if (typeof u !== "object") {
                    e2 = u;
                    var h = void 0;
                    var w = false;
                  } else if (f(u)) {
                    if (g !== void 0)
                      break a;
                    n = 0;
                    var g = u;
                    l = u.length;
                    if (l === 0)
                      break a;
                    u = g[n];
                    continue a;
                  } else {
                    h = u.to;
                    e2 = u.from || 0;
                    typeof h !== "number" && (h = e2 + (u.length || 0) - 1);
                    if (0 > h - e2)
                      break a;
                    w = true;
                  }
                  do
                    if (t === p) {
                      if (a2[e2] !== null)
                        return false;
                    } else if (u = a2[e2], u === null || u === void 0 || d(u, b2, t, p) === false)
                      return false;
                  while (w && ++e2 <= h);
                  if (++n === l)
                    break a;
                  u = g[n];
                } while (1);
              return true;
            }
            var f = Array.isArray, c = a(8);
            b.exports = d;
          },
          function(b, e, a) {
            function d(a2, b2) {
              return a2.reduce(function(a3, b3) {
                return c(b3) ? f(a3, b3, 0, b3.length) : c(b3.$keys) ? d(t(b3), a3) : a3;
              }, b2 || {});
            }
            function f(a2, d2, b2, e2) {
              if (b2 !== e2) {
                a2 = a2 || {};
                var p = a2.$keys || (a2.$keys = []), l = a2.$keysMap || (a2.$keysMap = {}), h = -1, m = 0, g = b2 + 1;
                var k = d2[b2];
                if (k === null)
                  return n;
                a:
                  do {
                    if (typeof k !== "object") {
                      var r = k;
                      typeof (b2 = l[r]) === "undefined" && (b2 = p.length);
                      p[b2] = r;
                      l[r] = b2;
                      k = f(a2[b2], d2, g, e2);
                      k !== void 0 && (a2[b2] = k);
                    } else if (c(k)) {
                      if (q !== void 0)
                        break a;
                      h = 0;
                      var q = k;
                      m = k.length;
                      if (m === 0)
                        break a;
                      k = q[h];
                      continue a;
                    } else {
                      b2 = k.to;
                      r = k.from || 0;
                      typeof b2 !== "number" && (b2 = r + (k.length || 0) - 1);
                      if (0 > b2 - r)
                        break a;
                      k = { from: r, length: b2 - r + 1 };
                      r = "[" + r + ".." + b2 + "]";
                      typeof (b2 = l[r]) === "undefined" && (b2 = p.length);
                      p[b2] = k;
                      l[r] = b2;
                      k = f(a2[b2], d2, g, e2);
                      k !== void 0 && (a2[b2] = k);
                    }
                    if (++h === m)
                      break a;
                    k = q[h];
                  } while (1);
                return a2;
              }
            }
            var c = Array.isArray, n = { $keys: [null], $keysMap: { "null": 0 } }, t = a(21);
            b.exports = d;
          },
          function(b, e, a) {
            function d(a2, b2, e2, p, m) {
              if (e2 === p)
                return true;
              a2 = a2 || {};
              var n = -1, l = 0, u, h = e2 + 1;
              var t = b2[e2];
              if (t === null)
                return c;
              a:
                do {
                  if (typeof t !== "object") {
                    e2 = t;
                    var g = void 0;
                    var k = false;
                  } else if (f(t)) {
                    if (r !== void 0)
                      break a;
                    n = 0;
                    var r = t;
                    l = t.length;
                    if (l === 0)
                      break a;
                    t = r[n];
                    continue a;
                  } else {
                    g = t.to;
                    e2 = t.from || 0;
                    typeof g !== "number" && (g = e2 + (t.length || 0) - 1);
                    if (0 > g - e2)
                      break a;
                    k = true;
                  }
                  do
                    h === p ? a2[e2] = m : (t = a2[e2], (u = d(t, b2, h, p, m)) ? t || (a2[e2] = u) : a2[e2] = m);
                  while (k && ++e2 <= g);
                  if (++n === l)
                    break a;
                  t = r[n];
                } while (1);
              return a2;
            }
            var f = Array.isArray, c = a(8);
            b.exports = function(a2, b2) {
              return a2.reduce(function(a3, b3) {
                return d(a3, b3, 0, b3.length, null);
              }, b2 || {});
            };
          },
          function(b, e, a) {
            function d(a2) {
              a2 = a2 || {};
              this._node = a2._node;
              this._path = a2._path || [];
              this._source = a2.source || a2._source;
              this._root = a2._root || new c(a2, this);
              this._recycleJSON = a2.recycleJSON === true || a2._recycleJSON;
              this._scheduler = a2.scheduler || a2._scheduler || new p();
              a2._seed ? (this._recycleJSON = true, this._seed = a2._seed, typeof a2.treatErrorsAsValues === "undefined" && (a2.treatErrorsAsValues = true)) : this._recycleJSON && (this._seed = {}, this._seed.__proto__ = n.prototype, typeof a2.treatErrorsAsValues === "undefined" && (a2.treatErrorsAsValues = true));
              this._boxed = a2.boxed === true || a2._boxed || false;
              this._materialized = a2.materialized === true || a2._materialized || false;
              this._treatErrorsAsValues = a2.treatErrorsAsValues === true || a2._treatErrorsAsValues || false;
              this._allowFromWhenceYouCame = a2.allowFromWhenceYouCame === true || a2._allowFromWhenceYouCame || false;
              a2.cache && this.setCache(a2.cache);
            }
            var f = a(94), c = a(68), n = a(3), t = a(67), l = a(98), p = a(56), m = a(36);
            a(9);
            var q = a(6), x = a(57), u = a(10), h = a(58), w = a(19), g = a(18), k = a(24), r = a(78), B = a(25);
            b.exports = d;
            d.prototype.constructor = d;
            d.prototype.get = function() {
              var a2 = this._seed;
              a2 || (a2 = {}, a2.__proto__ = n.prototype);
              for (var b2 = arguments.length, c2 = Array(b2), d2 = 0; d2 < b2; d2++)
                c2[d2] = arguments[d2];
              return new f("get", this, c2)._toJSON(a2, []);
            };
            d.prototype.set = function() {
              var a2 = {};
              a2.__proto__ = n.prototype;
              for (var b2 = arguments.length, c2 = Array(b2), d2 = 0; d2 < b2; d2++)
                c2[d2] = arguments[d2];
              return new f("set", this, c2)._toJSON(a2, []);
            };
            d.prototype.preload = function() {
              for (var a2 = arguments.length, b2 = Array(a2), c2 = 0; c2 < a2; c2++)
                b2[c2] = arguments[c2];
              return new f("get", this, b2)._toJSON(null, []);
            };
            d.prototype.call = function() {
              var a2 = {};
              a2.__proto__ = n.prototype;
              for (var b2 = arguments.length, c2 = Array(b2), d2 = 0; d2 < b2; d2++)
                c2[d2] = arguments[d2];
              return new f("call", this, c2)._toJSON(a2, []);
            };
            d.prototype.invalidate = function() {
              for (var a2 = arguments.length, b2 = Array(a2), c2 = 0; c2 < a2; c2++)
                b2[c2] = arguments[c2];
              return new f("invalidate", this, b2)._toJSON(null, null).then();
            };
            d.prototype.deref = a(87);
            d.prototype._hasValidParentReference = a(86);
            d.prototype.getValue = function(a2) {
              return new f("get", this, [a2])._toJSON({}, []).lift(function(b2) {
                return this.subscribe({ onNext: function(c2) {
                  var d2 = -1;
                  c2 = c2.json;
                  for (var g2 = a2.length; c2 && !c2.$type && ++d2 < g2; )
                    c2 = c2[a2[d2]];
                  b2.onNext(c2);
                }, onError: b2.onError.bind(b2), onCompleted: b2.onCompleted.bind(b2) });
              });
            };
            d.prototype.setValue = function(a2, b2) {
              a2 = arguments.length === 1 ? a2.path : a2;
              b2 = arguments.length === 1 ? a2 : { path: a2, value: b2 };
              return new f("set", this, [b2])._toJSON({}, []).lift(function(b3) {
                return this.subscribe({ onNext: function(c2) {
                  var d2 = -1;
                  c2 = c2.json;
                  for (var g2 = a2.length; c2 && !c2.$type && ++d2 < g2; )
                    c2 = c2[a2[d2]];
                  b3.onNext(c2);
                }, onError: b3.onError.bind(b3), onCompleted: b3.onCompleted.bind(b3) });
              });
            };
            d.prototype.setCache = function(a2) {
              var b2 = this._root, c2 = b2.cache;
              if (a2 !== c2) {
                var d2 = { _path: [], _boxed: false, _root: b2, _materialized: false, _treatErrorsAsValues: false };
                b2.cache = this._node = {};
                typeof c2 !== "undefined" && (b2.expired = [], b2["f_head"] = void 0, b2["f_tail"] = void 0, this._recycleJSON && (this._seed = {}, this._seed.__proto__ = n.prototype));
                var f2, e2;
                h(a2) ? f2 = g(d2, [a2]) : x(a2) ? f2 = w(d2, [a2]) : q(a2) && (f2 = w(d2, [{ json: a2 }]));
                f2 && (f2[0].length && k(d2, f2[0], null, false, false), f2[2] && (e2 = b2.onChange) && e2.call(b2.topLevelModel));
              } else
                typeof c2 === "undefined" && (this._root.cache = {});
              return this;
            };
            d.prototype.getCache = function() {
              for (var a2 = arguments.length, b2 = Array(a2), c2 = 0; c2 < a2; c2++)
                b2[c2] = arguments[c2];
              if (b2.length === 0)
                return r(this, this._root.cache);
              a2 = {};
              a2.__proto__ = n.prototype;
              a2 = B({ _path: [], _root: this._root, _boxed: this._boxed, _materialized: this._materialized, _treatErrorsAsValues: this._treatErrorsAsValues }, b2, a2).data;
              a2.paths = m(b2);
              return a2;
            };
            d.prototype.getVersion = function(a2) {
              a2 = a2 || [];
              if (Array.isArray(a2) === false)
                throw Error("Model#getVersion must be called with an Array path.");
              this._path.length && (a2 = this._path.concat(a2));
              return this._getVersion(this, a2);
            };
            d.prototype._clone = function(a2) {
              var b2 = new d(this);
              if (a2)
                for (var c2 in a2) {
                  var g2 = a2[c2];
                  g2 === "delete" ? delete b2[c2] : c2 === "_path" ? (b2[c2] = g2, a2.hasOwnProperty("_node") === false && delete b2._node) : b2[c2] = g2;
                }
              0 < b2._path.length && (b2.setCache = void 0);
              return b2;
            };
            d.prototype.batch = function(a2) {
              var b2;
              typeof a2 === "number" ? b2 = new l(Math.round(Math.abs(a2))) : a2 ? typeof a2.schedule === "function" ? b2 = a2 : typeof a2 === "function" && (b2 = { scheudle: a2 }) : b2 = new l(1);
              return this._clone({ _scheduler: b2 });
            };
            d.prototype.unbatch = function() {
              return this._clone({ _scheduler: new p() });
            };
            d.prototype.treatErrorsAsValues = function() {
              return this._clone({ _treatErrorsAsValues: true });
            };
            d.prototype.asDataSource = function() {
              return new t(this);
            };
            d.prototype._materialize = function() {
              return this._clone({ _materialized: true });
            };
            d.prototype._dematerialize = function() {
              return this._clone({ _materialized: "delete" });
            };
            d.prototype.boxValues = function() {
              return this._clone({ _boxed: true });
            };
            d.prototype.unboxValues = function() {
              return this._clone({ _boxed: "delete" });
            };
            d.prototype.withoutDataSource = function() {
              return this._clone({ _source: "delete" });
            };
            d.prototype.inspect = function() {
              return "{ v: " + this.getVersion() + " p: [" + this._path.join(", ") + "] }";
            };
            d.prototype.toJSON = function() {
              return { $type: "ref", value: this.getPath() };
            };
            d.prototype.getPath = function() {
              return this._path.slice(0);
            };
            d.prototype._fromWhenceYouCame = function(a2) {
              return this._clone({ _allowFromWhenceYouCame: a2 === void 0 ? true : a2 });
            };
            d.prototype._optimizePath = function(a2) {
              a2 = u(this._root.cache, a2);
              return (a2 && a2["f_abs_path"] || []).slice(0);
            };
            d.prototype._getVersion = a(79);
            d.prototype._getPathValuesAsPathMap = k;
            d.prototype._getPathValuesAsJSONG = B;
            d.prototype._setPathValues = a(30);
            d.prototype._setPathMaps = a(19);
            d.prototype._setJSONGs = a(18);
            d.prototype._setCache = a(19);
            d.prototype._invalidatePathValues = a(28);
            d.prototype._invalidatePathMaps = a(47);
          },
          function(b, e) {
            function a(a2) {
              this._model = a2._materialize().treatErrorsAsValues();
            }
            a.prototype.get = function(a2) {
              return this._model.get.apply(this._model, a2)._toJSONG();
            };
            a.prototype.set = function(a2) {
              return this._model.set(a2)._toJSONG();
            };
            a.prototype.call = function(a2, b2, c, e2) {
              return this._model.call.apply(this._model, [a2, b2, c].concat(e2))._toJSONG();
            };
            b.exports = a;
          },
          function(b, e, a) {
            function d(a2, b2) {
              a2 = a2 || {};
              this.cache = {};
              this.version = -1;
              this.syncRefCount = 0;
              this.maxRetryCount = 10;
              this.topLevelModel = b2;
              this.requests = new f(this);
              this.expired = a2.expired || [];
              this.collectRatio = 0.75;
              this.maxSize = Math.pow(2, 53) - 1;
              typeof a2.collectRatio === "number" && (this.collectRatio = a2.collectRatio);
              typeof a2.maxSize === "number" && (this.maxSize = a2.maxSize);
              typeof a2.comparator === "function" && (this.comparator = a2.comparator);
              typeof a2.branchSelector === "function" && (this.branchSelector = a2.branchSelector);
              typeof a2.errorSelector === "function" && (this.errorSelector = a2.errorSelector);
              typeof a2.branchSelector === "function" && (this.branchSelector = a2.branchSelector);
              typeof a2.onChange === "function" && (this.onChange = a2.onChange);
              typeof a2.onChangesCompleted === "function" && (this.onChangesCompleted = a2.onChangesCompleted);
            }
            var f = a(95);
            a(32);
            d.comparator = d.prototype.comparator = function(a2, b2) {
              var c = a2 && a2.$type, d2;
              var f2 = b2 && b2.$type;
              if (c) {
                if (!f2)
                  return a2.value === b2;
                if (c !== f2)
                  return false;
                if ((d2 = b2.$timestamp) < (f2 = a2.$timestamp))
                  return true;
                if (d2 !== void 0 && f2 === void 0 || a2.$expires !== b2.$expires)
                  return false;
                if (c === "ref") {
                  a2 = a2.value;
                  c = a2.length;
                  b2 = b2.value;
                  if (c !== b2.length)
                    return false;
                  for (; ~--c; )
                    if (a2[c] !== b2[c])
                      return false;
                  return true;
                }
                return a2.value === b2.value;
              }
              return f2 ? false : a2 === b2;
            };
            b.exports = d;
          },
          function(b, e, a) {
            var d = a(24), f = a(25);
            b.exports = { json: function(a2, b2, f2, e2) {
              var c = false;
              if (!b2)
                return { missing: false, hasValue: false };
              var n = [].concat(b2[1] || []), l = [].concat(b2[2] || []), t = [].concat(b2[3] || []);
              b2 = (a2._path || []).concat(b2[0] || []);
              e2 && t && t.length && (c = d(a2, t, f2, e2, true).hasValue);
              return {
                data: f2,
                missing: true,
                hasValue: c,
                fragments: [b2, n, l, t]
              };
            }, jsonGraph: function(a2, b2, d2, e2) {
              var c = false;
              if (!b2)
                return { missing: false, hasValue: false };
              var n = [].concat(b2[1] || []), l = [].concat(b2[2] || []), t = [].concat(b2[3] || []);
              b2 = (a2._path || []).concat(b2[0] || []);
              e2 && t && t.length && (c = f({ _root: a2._root, _boxed: a2._boxed, _materialized: a2._materialized, _treatErrorsAsValues: a2._treatErrorsAsValues }, t, d2, true, true).hasValue);
              return { data: d2, missing: true, hasValue: c, fragments: [b2, n, l, t] };
            } };
          },
          function(b, e, a) {
            b.exports = { json: a(40), jsonGraph: a(43) };
          },
          function(b, e, a) {
            var d = a(1);
            b.exports = function(a2, b2, e2, t, l, p) {
              var c = -1;
              b2 += !!l;
              l = Array(b2);
              for (a2 = p ? d(a2) : a2.value; ++c < b2; )
                l[c] = t[c];
              (e2.errors || (e2.errors = [])).push({ path: l, value: a2 });
            };
          },
          function(b, e, a) {
            function d(a2, b2, g2, e2, q2, C, D, E, F, A, z, G, M, I, N, K, P, H, L, J, R) {
              var k, r = z;
              if (b2 === void 0 || (k = b2.$type) !== void 0 || e2 === void 0)
                return n[1] = b2 === void 0, n[0] = m(b2, k, g2, e2, q2, C, D, E, q2, F, A, r, M, I, N, K, P, H, L, J, t, f, u), n;
              var v;
              k = "";
              z = e2.$keys;
              var B = q2 + 1, y = A + 1;
              if (R && G) {
                var V = G.value;
                var W = G["f_abs_path"];
              }
              if (!g2 || typeof g2 !== "object")
                g2 = void 0;
              else if (v = g2["f_meta"]) {
                var U = b2["f_abs_path"];
                var T = v.abs_path;
                K || g2 instanceof l || (g2.__proto__ = {}, g2.__proto__["f_meta"] = v, g2.__proto__.__proto__ = l.prototype);
                if (!c(U, T)) {
                  v.$code = "";
                  v.status = L && "pending" || "incomplete";
                  v.abs_path = U;
                  v.version = b2["f_version"];
                  V && (v.deref_to = V);
                  W && (v.deref_from = W);
                  if (T = v.keys)
                    for (O in v.keys = /* @__PURE__ */ Object.create(null), T)
                      T[O] && delete g2[O];
                  n[0] = g2;
                  n[1] = true;
                  return n;
                }
                if (v.version === b2["f_version"] && v.$code === e2.$code)
                  return D.hasValue = true, n[0] = g2, n[1] = false, n;
                T = v.keys;
                v.abs_path = U;
                v.version = b2["f_version"];
                V && (v.deref_to = V);
                W && (v.deref_from = W);
              }
              U = /* @__PURE__ */ Object.create(null);
              var ha = -1, ia = z.length, Z = false;
              a:
                for (; ++ha < ia; ) {
                  r = z[ha];
                  var aa = e2[ha];
                  if (r === null) {
                    if (aa !== void 0)
                      throw new h();
                    k = "" + w("" + k + "null");
                  } else {
                    if (typeof r !== "object") {
                      var O = r;
                      var ca = void 0;
                      var da = false;
                      var ea = O;
                    } else {
                      ca = r.to;
                      O = r.from || 0;
                      typeof ca !== "number" && (ca = O + (r.length || 0) - 1);
                      if (0 > ca - O)
                        break a;
                      da = true;
                      ea = "[" + O + ".." + ca + "]";
                    }
                    do {
                      r = false;
                      var ka = g2 && g2[O];
                      var la = F;
                      var ma = y;
                      var na = G;
                      var fa = b2[O];
                      E[q2] = O;
                      F[A] = O;
                      if (aa === void 0) {
                        if (d(a2, fa, ka, aa, B, C, D, E, la, ma, r, na, M, I, N, K, P, H, L, J, R), n[1] === true && (Z = true), (ka = n[0]) === void 0 && !H) {
                          g2 && g2.hasOwnProperty(O) && delete g2[O];
                          continue;
                        }
                      } else {
                        if (fa && fa.$type === "ref" && !p(fa, N)) {
                          var ja = x(a2, fa, M, N);
                          fa = ja[0];
                          r = true;
                          la = ja[1];
                          na = ja[2];
                          ma = la.length;
                          ja[0] = ja[1] = ja[2] = void 0;
                        }
                        d(a2, fa, ka, aa, B, C, D, E, la, ma, r, na, M, I, N, K, P, H, L, J, R);
                        n[1] === true && (Z = true);
                        if ((ka = n[0]) === void 0) {
                          g2 && g2.hasOwnProperty(O) && delete g2[O];
                          continue;
                        }
                      }
                      v === void 0 && (v = {}, v.version = b2["f_version"], v.abs_path = b2["f_abs_path"], V && (v.deref_to = V), W && (v.deref_from = W), g2 = {}, g2["f_meta"] = v, g2.__proto__ = l.prototype, K ? g2 = K(g2) : (r = g2, g2 = {}, g2.__proto__ = r));
                      U[O] = true;
                      T && O in T && (T[O] = false);
                      g2[O] = ka;
                    } while (da && ++O <= ca);
                    k = "" + w("" + k + (Z ? "" : ea) + (aa ? aa.$code : ""));
                  }
                }
              if (v && (v.$code = k, v.keys = U, v.status = Z ? L ? "pending" : H ? "resolved" : "incomplete" : "resolved", T))
                for (O in T)
                  T[O] && delete g2[O];
              n[0] = g2;
              n[1] = Z;
              return n;
            }
            function f(a2, b2, c2, d2, e2, h2, n2, u2, m2, p2, l2, t2, w2, x2, N) {
              if (p2)
                return x2(l2, a2, b2, b2, t2, w2, N, m2, c2, d2, n2, u2, h2, f);
              a2 = a2 ? g(a2) : [[]];
              var k = d2.slice(0, e2);
              return a2.forEach(function(a3) {
                e2 = b2 + a3.length;
                return q(k.concat(a3), b2, c2, d2, e2, h2, n2, u2, m2, false, l2, t2, w2, x2, N);
              });
            }
            function c(a2, b2) {
              if (a2 === b2)
                return true;
              var c2 = a2.length;
              if (c2 !== b2.length)
                return false;
              for (; ~--c2; )
                if (a2[c2] !== b2[c2])
                  return false;
              return true;
            }
            var n = Array(2), t = a(42), l = a(3), p = a(0), m = a(16), q = a(27), x = a(41), u = a(77), h = a(4);
            a(12);
            var w = a(22), g = a(21);
            b.exports = d;
          },
          function(b, e, a) {
            function d(a2, b2, e2, r, B, v, y, C, D, E, F, A, z, G, M, I, N, K, P, H, L, J) {
              var g;
              if (b2 === void 0 || (g = b2.$type) || B === D)
                return f[1] = b2 === void 0, f[0] = p(b2, g, e2, r, B, v, y, C, D, E, F, A, G, M, I, N, K, P, H, L, n, t, q), f;
              var k, w = B + 1, S = -1, X = 0, ba = F + 1;
              A = r[B];
              if (A === null) {
                if (w < D)
                  throw new u();
                f[0] = e2;
                f[1] = false;
                return f;
              }
              if (J && z) {
                var V = z.value;
                var W = z["f_abs_path"];
              }
              if (!e2 || typeof e2 !== "object")
                e2 = void 0;
              else if (k = e2["f_meta"])
                k.version = b2["f_version"], k.abs_path = b2["f_abs_path"], V && (k.deref_to = V), W && (k.deref_from = W);
              var U = false;
              a:
                do {
                  if (typeof A !== "object") {
                    g = A;
                    var T = void 0;
                    var ha = false;
                  } else if (c(A)) {
                    if (ia !== void 0)
                      throw new h(r, ia);
                    S = 0;
                    var ia = A;
                    X = A.length;
                    if (X === 0)
                      break a;
                    A = ia[S];
                    continue a;
                  } else {
                    T = A.to;
                    g = A.from || 0;
                    typeof T !== "number" && (T = g + (A.length || 0) - 1);
                    if (0 > T - g)
                      break a;
                    ha = true;
                  }
                  do {
                    A = false;
                    var Z = e2 && e2[g];
                    var aa = E;
                    var O = ba;
                    var ca = z;
                    var da = b2[g];
                    C[B] = g;
                    E[F] = g;
                    if (w === D) {
                      if (d(a2, da, Z, r, w, v, y, C, D, aa, O, A, ca, G, M, I, N, K, P, H, L, J), f[1] === true && (U = true), (Z = f[0]) === void 0 && !P)
                        continue;
                    } else {
                      if (da && da.$type === "ref" && !m(da, I)) {
                        var ea = x(a2, da, G, I);
                        da = ea[0];
                        A = true;
                        aa = ea[1];
                        ca = ea[2];
                        O = aa.length;
                        ea[0] = ea[1] = ea[2] = void 0;
                      }
                      d(a2, da, Z, r, w, v, y, C, D, aa, O, A, ca, G, M, I, N, K, P, H, L, J);
                      f[1] === true && (U = true);
                      if ((Z = f[0]) === void 0)
                        continue;
                    }
                    k === void 0 && (k = {}, k.version = b2["f_version"], k.abs_path = b2["f_abs_path"], V && (k.deref_to = V), W && (k.deref_from = W), e2 = {}, e2["f_meta"] = k, e2.__proto__ = l.prototype, N && (e2 = N(e2)));
                    e2[g] = Z;
                  } while (ha && ++g <= T);
                  if (++S === X)
                    break a;
                  A = ia[S];
                } while (1);
              k && (k.status = U ? H ? "pending" : P ? "resolved" : "incomplete" : "resolved");
              f[0] = e2;
              f[1] = U;
              return f;
            }
            var f = Array(2), c = Array.isArray, n = a(42), t = a(27), l = a(3), p = a(16), m = a(0), q = a(44), x = a(41), u = a(4), h = a(12);
            b.exports = d;
          },
          function(b, e, a) {
            var d = Array(2), f = a(1), c = a(26), n = a(13), t = a(0), l = a(7), p = a(52);
            b.exports = function(a2, b2, e2, u, h) {
              n(e2, b2);
              var m, g = 0, k = a2, r = b2.value, q = r, v = r.length;
              do {
                if (g === 0 && (m = b2["f_context"]) !== void 0)
                  k = m, g = v;
                else {
                  var x = r[g++];
                  if ((k = k[x]) === void 0)
                    break;
                }
                if (g === v) {
                  x = k.$type;
                  if (x !== void 0 && t(k, h))
                    break;
                  else {
                    if (k === b2)
                      throw new p(r);
                    k !== m && l(b2, k);
                  }
                  if (x === "ref")
                    n(e2, k), u && c(f(k), r, v, u), g = 0, b2 = k, k = a2, r = q = b2.value, v = r.length;
                  else
                    break;
                } else if (k.$type !== void 0)
                  break;
              } while (1);
              g < v && k !== void 0 && (v = g);
              g = -1;
              for (r = Array(v); ++g < v; )
                r[g] = q[g];
              d[0] = k;
              d[1] = r;
              return d;
            };
          },
          function(b, e, a) {
            var d = a(1), f = a(26);
            b.exports = function(a2, b2, e2, l, p, m, q, x, u, h, w) {
              w = a2.value;
              if (h || b2 === "ref" || b2 === "error" || !a2["f_wrapped_value"] || typeof w === "object")
                w = d(a2);
              p.hasValue = true;
              f(w, q, x, l);
              (l.paths || (l.paths = [])).push(m.slice(0, e2 + !!u));
              return w;
            };
          },
          function(b, e, a) {
            function d(a2, b2, g2, e2, x2, C, D, E, F, A, z, G, M, I, N, K, P, H) {
              var k;
              if (b2 === void 0 || (k = b2.$type) || e2 === E)
                return m(b2, k, x2, g2, e2, x2, C, D, E, F, A, z, G, M, I, void 0, N, K, P, H, t, f, q);
              var r = e2 + 1, v = -1, B = 0, y = A + 1;
              z = g2[e2];
              if (z === null) {
                if (r < E)
                  throw new h();
              } else {
                a:
                  do {
                    if (typeof z !== "object") {
                      k = z;
                      var S = void 0;
                      var X = false;
                    } else if (c(z)) {
                      if (ba !== void 0)
                        throw new w(g2, ba);
                      v = 0;
                      var ba = z;
                      B = z.length;
                      if (B === 0)
                        break a;
                      z = ba[v];
                      continue a;
                    } else {
                      S = z.to;
                      k = z.from || 0;
                      typeof S !== "number" && (S = k + (z.length || 0) - 1);
                      if (0 > S - k)
                        break a;
                      X = true;
                    }
                    do {
                      z = false;
                      var V = F;
                      var W = y;
                      var U = b2[k];
                      D[e2] = k;
                      F[A] = k;
                      if (U && r < E && U.$type === "ref" && !p(U, I)) {
                        x2 && l(n(U), F, W, x2);
                        var T = u(a2, U, G, x2, I);
                        U = T[0];
                        z = true;
                        V = T[1];
                        W = V.length;
                        T[0] = T[1] = void 0;
                      }
                      d(a2, U, g2, r, x2, C, D, E, V, W, z, G, M, I, N, K, P, H);
                    } while (X && ++k <= S);
                    if (++v === B)
                      break a;
                    z = ba[v];
                  } while (1);
              }
            }
            function f(a2, b2, c2, d2, e2, f2, h2, m2, u2, p2, q2, t2, w2, I, N) {
              var k;
              if (q2 && p2) {
                (q2.paths || (q2.paths = [])).push((k = e2 - b2 === 0) && d2.slice(0, b2 + !!f2) || d2.slice(0, b2).concat(a2.slice(b2, e2 + !!f2)));
                var r = l(k && n(g) || void 0, h2, m2, q2, !k);
              }
              return x(a2, b2, c2, d2, e2, f2, h2, m2, u2, !k && p2, r, t2, true, I, N);
            }
            var c = Array.isArray, n = a(1), t = a(75), l = a(26), p = a(0), m = a(16), q = a(44), x = a(27), u = a(74), h = a(4), w = a(12), g = a(8);
            b.exports = d;
          },
          function(b, e, a) {
            function d(a2, b2, e2, x, u, h, w, g, k, r, B, v, y, C) {
              if (b2 === void 0)
                return c(void 0, void 0, a2, b2, e2, void 0, k, r, e2, B, v, y, w, void 0, false, u, h, false, g, false, void 0, C, void 0), h ? f(l) : void 0;
              var m, q, p = b2.$keys, A = e2 + 1, z = v + 1;
              a2 && typeof a2 === "object" ? ((m = a2["f_meta"]) ? q = m.keys : a2["f_meta"] = m = {}, m.$code = "", m.status = g ? "pending" : "resolved", m.version = w.version, m.abs_path = B.slice(0, v)) : (a2 = {}, a2.__proto__ = n.prototype, a2["f_meta"] = m = {}, m.$code = "", m.status = g ? "pending" : "resolved", m.version = w.version, m.abs_path = B.slice(0, v), u && (a2 = u(a2)));
              x = /* @__PURE__ */ Object.create(null);
              var G = -1, M = p.length;
              a:
                for (; ++G < M; ) {
                  var I = p[G];
                  var N = b2[G];
                  if (I === null) {
                    if (N !== void 0)
                      throw new t();
                  } else {
                    if (typeof I !== "object") {
                      var K = I;
                      var P = void 0;
                      I = false;
                    } else {
                      P = I.to;
                      K = I.from || 0;
                      typeof P !== "number" && (P = K + (I.length || 0) - 1);
                      if (0 > P - K)
                        break a;
                      I = true;
                    }
                    do
                      r[e2] = K, B[v] = K, x[K] = true, q && K in q && (q[K] = false), a2[K] = d(a2[K], N, A, A, u, h, w, g, k, r, B, z, y, C);
                    while (I && ++K <= P);
                  }
                }
              m.keys = x;
              if (q)
                for (K in q)
                  q[K] && delete a2[K];
              return a2;
            }
            var f = a(1), c = a(16), n = a(3), t = a(4);
            a(12);
            var l = a(8);
            b.exports = d;
          },
          function(b, e, a) {
            function d(a2, b2, e2, p) {
              var n, q;
              if (!a2 || typeof a2 !== "object")
                return a2;
              if (n = a2.$type) {
                if ((q = a2.value) === void 0)
                  p ? q = { $type: "atom" } : a2["f_wrapped_value"] && (q = f(a2));
                else if (e2 || n === "ref" || n === "error" || !a2["f_wrapped_value"] || typeof q === "object")
                  q = f(a2);
                return q;
              }
              n = Object.keys(a2);
              for (var l = n.length, u = -1; ++u < l; ) {
                var h = n[u];
                h === "$size" || c(h) || (q = d(a2[h], b2 && b2[h], e2, p)) === void 0 || (b2 === void 0 && (b2 = {}), b2[h] = q);
              }
              return b2;
            }
            var f = a(1), c = a(20);
            b.exports = function(a2, b2) {
              return d(b2, {}, a2._boxed, a2._materialized);
            };
          },
          function(b, e, a) {
            var d = a(17);
            b.exports = function(a2, b2) {
              a2 = (a2 = d(a2, b2)) && a2["f_version"];
              return a2 == null ? -1 : a2;
            };
          },
          function(b, e, a) {
            function d(a2, d2, e2, p, m) {
              d2 = c(d2);
              e2 = false;
              p = -1;
              for (var n = d2.length; ++p < n; ) {
                var l = d2[p], u = l.inputType;
                l = l.arguments;
                0 < l.length && (u === "PathValues" && (l = l.map(f)), (0, b.exports["invalidate" + u])(a2, l, m) && (e2 = true));
              }
              e2 && (m = a2._root.onChange) && m.call(a2._root.topLevelModel);
              return {};
            }
            function f(a2) {
              return a2.path || a2.paths;
            }
            var c = a(45);
            b.exports = { json: d, jsonGraph: d, invalidatePathMaps: a(47), invalidatePathValues: a(28) };
          },
          function(b, e, a) {
            var d = a(51), f = a(0), c = a(46), n = a(2), t = a(50), l = a(9), p = a(49), m = a(32), q = a(11);
            b.exports = function(a2, b2, e2, w, g, k, r, B, v, y, C, D) {
              var h, u, x;
              if (b2 === e2) {
                if (e2 === void 0)
                  return e2;
                if (e2 === null)
                  return b2 = d(e2, void 0, e2), a2 = q(a2, -b2.$size, v, r), b2 = c(b2, a2, w, void 0, k);
                if ((u = !(!b2 || typeof b2 !== "object")) && (h = b2.$type) === void 0)
                  return b2["f_parent"] === void 0 && c(b2, a2, w, r, k), b2;
              } else if (u = !(!b2 || typeof b2 !== "object"))
                h = b2.$type;
              if (h !== "ref") {
                if (x = !(!e2 || typeof e2 !== "object"))
                  var z = e2.$type;
                if (u && !h && (e2 == null || x && !z))
                  return b2;
              } else {
                if (e2 == null) {
                  if (f(b2, D)) {
                    n(b2, B, v);
                    return;
                  }
                  return b2;
                }
                if (x = !(!e2 || typeof e2 !== "object")) {
                  if (z = e2.$type, z === "ref")
                    if (b2 === e2) {
                      if (b2["f_parent"] != null)
                        return b2;
                    } else {
                      var G = b2.$timestamp;
                      var M = e2.$timestamp;
                      if (!f(b2, D) && !f(e2, D) && M < G)
                        return;
                    }
                }
              }
              if (h && x && !z)
                return c(t(b2, e2, a2, w, v, r), a2, w, void 0, k);
              z || !x ? (z === "error" && C && (e2 = C(p(g, w), e2)), z && b2 === e2 ? b2["f_parent"] || (b2 = d(b2, h, b2.value), a2 = q(a2, -b2.$size, v, r), b2 = c(b2, a2, w, r, k)) : (g = true, h || z ? u && f(b2, D) || (g = y ? !(3 > y.length ? y(b2, e2) : y(b2, e2, k.slice(0, k.index))) : m(e2) < m(b2) === false) : g = true, g && (y = l(b2) - l(e2 = d(e2, z, z ? e2.value : e2)), b2 = t(b2, e2, a2, w, v, r), a2 = q(a2, y, v, r), b2 = c(b2, a2, w, r, k))), f(b2, true) && n(b2, B, v)) : b2 == null && (b2 = c(e2, a2, w, void 0, k));
              return b2;
            };
          },
          function(b, e, a) {
            function d(a2, d2, e2) {
              var n2 = false, m = -1, h = d2.length, l2 = [], g = [], k = a2._root, r = k.errorSelector;
              e2 = e2 && !a2._source;
              for (k = a2._source ? null : k.comparator; ++m < h; ) {
                var q = d2[m], p = q.inputType;
                q = q.arguments;
                if (0 < q.length) {
                  var t2 = (0, b.exports["set" + p])(a2, q, r, k, e2);
                  n2 = n2 || t2[2];
                  g.push.apply(g, t2[1]);
                  p === "PathValues" ? l2.push.apply(l2, q.map(f)) : p === "JSONGraphs" ? l2.push.apply(l2, c(q, f)) : l2.push.apply(l2, t2[0]);
                }
              }
              return { changed: n2, requested: l2, optimized: g };
            }
            function f(a2) {
              return a2.path || a2.paths;
            }
            function c(a2, b2) {
              for (var c2 = -1, d2 = -1, e2 = a2.length, f2 = []; ++d2 < e2; )
                for (var n2 = b2(a2[d2], d2, a2), g = -1, k = n2.length; ++g < k; )
                  f2[++c2] = n2[g];
              return f2;
            }
            var n = a(24), t = a(25), l = a(45);
            b.exports = { json: function(a2, b2, c2, e2, f2) {
              var h, m = l(b2);
              var g = d(a2, m, f2);
              if ((b2 = g.requested).length) {
                if (!(h = g.changed) || e2)
                  var k = n(a2, b2, c2, e2, f2);
                if (h) {
                  var r = t({ _root: a2._root, _boxed: a2._boxed, _materialized: true, _treatErrorsAsValues: a2._treatErrorsAsValues }, g.optimized, {}, e2, f2);
                  var q = r.data;
                  var p = q.paths;
                  r = r.requested;
                  (e2 = a2._root.onChange) && e2.call(a2._root.topLevelModel);
                }
              }
              return { args: m, data: c2, missing: p, relative: b2, fragments: q, requested: r, error: k && k.error, errors: k && k.errors, hasValue: k && k.hasValue };
            }, jsonGraph: function(a2, b2, c2, e2, f2) {
              var h, n2 = l(b2);
              var g = d(a2, n2, f2);
              if ((b2 = g.requested).length && (e2 || (h = g.changed))) {
                var k = t({ _root: a2._root, _boxed: a2._boxed, _materialized: true, _treatErrorsAsValues: a2._treatErrorsAsValues }, g.optimized, c2, e2, f2);
                var r = k.data;
                var m = r.paths;
                var q = k.requested;
                h && (e2 = a2._root.onChange) && e2.call(a2._root.topLevelModel);
              }
              return { args: n2, data: c2, missing: m, relative: b2, fragments: r, requested: q, error: k && k.error, hasValue: k && k.hasValue };
            }, setPathMaps: a(19), setPathValues: a(30), setJSONGraphs: a(18) };
          },
          function(b, e, a) {
            b.exports = function(a2, b2) {
              for (var c = a2["f_refs_length"] || 0, d = b2["f_refs_length"] || 0, e2 = -1; ++e2 < c; ) {
                var f = a2["f_ref" + e2];
                f !== void 0 && (f["f_context"] = b2, f["f_ref_index"] = d + e2, b2["f_ref" + (d + e2)] = f, a2["f_ref" + e2] = void 0);
              }
              b2["f_refs_length"] = c + d;
              a2["f_refs_length"] = void 0;
              return b2;
            };
          },
          function(b, e, a) {
            b.exports = function(a2) {
              for (var b2 = -1, c = a2["f_refs_length"] || 0; ++b2 < c; ) {
                var d = a2["f_ref" + b2];
                d != null && (d["f_context"] = d["f_ref_index"] = a2["f_ref" + b2] = void 0);
              }
              a2["f_refs_length"] = void 0;
              return a2;
            };
          },
          function(b, e, a) {
            b.exports = function(a2) {
              var b2 = a2["f_context"];
              if (b2) {
                for (var c = (a2["f_ref_index"] || 0) - 1, d = (b2["f_refs_length"] || 0) - 1; ++c <= d; ) {
                  var e2 = b2["f_ref" + (c + 1)];
                  (b2["f_ref" + c] = e2) && (e2["f_ref_index"] = c);
                }
                b2["f_refs_length"] = d;
                a2["f_ref_index"] = a2["f_context"] = void 0;
              }
              return a2;
            };
          },
          function(b, e, a) {
            b.exports = function() {
              var a2 = this._referenceContainer;
              return this._allowFromWhenceYouCame && a2 !== true ? a2 === false || a2 && a2["f_parent"] === void 0 || a2 && a2["f_invalidated"] ? false : true : true;
            };
          },
          function(b, e, a) {
            var d = a(3), f = a(10);
            a(89);
            b.exports = function(a2) {
              var b2;
              if (!a2 || typeof a2 !== "object" || !(b2 = a2["f_meta"]) || typeof b2 !== "object")
                return null;
              var c = this._root.cache, e2 = this._recycleJSON, p = b2.abs_path, m;
              if (!p) {
                if (e2) {
                  var q = { json: a2 };
                  q.__proto__ = d.prototype;
                }
                return this._clone({ _node: void 0, _seed: q });
              }
              if (p.length === 0)
                return e2 && (q = { json: a2 }, q.__proto__ = d.prototype), this._clone({ _node: c, _path: p, _referenceContainer: true, _seed: q });
              var x = b2.deref_to, u = b2.deref_from, h = f(c, p), w = "e";
              if (u) {
                w = false;
                b2 = -1;
                var g = u.length;
                for (m = c; ++b2 < g && (m = m[u[b2]], m && !m.$type); )
                  ;
                if (x && m && m.$type === "ref") {
                  for (w = true, g = x.length, c = m.value, b2 = 0; b2 < g; ++b2)
                    if (c[b2] !== x[b2]) {
                      h = void 0;
                      w = false;
                      break;
                    }
                }
              }
              w ? w === "e" && (m = true) : m = false;
              e2 && (q = { json: a2 }, q.__proto__ = d.prototype);
              return this._clone({ _seed: q, _node: h, _path: p, _referenceContainer: m });
            };
          },
          function(b, e, a) {
            e = a(5);
            b.exports = e("BoundJSONGraphModelError", function() {
              this.message = "It is not legal to use the JSON Graph format from a bound Model. JSON Graph format can only be used from a root model.";
            });
          },
          function(b, e, a) {
            e = a(5);
            b.exports = e("InvalidDerefInputError", function() {
              this.message = "Deref can only be used with a non-primitive object from get, set, or call.";
            });
          },
          function(b, e, a) {
            e = a(5);
            b.exports = e("InvalidModelError", function(a2, b2) {
              this.message = "The boundPath of the model is not valid since a value or error was found before the path end.";
              this.boundPath = a2;
              this.shortedPath = b2;
            });
          },
          function(b, e, a) {
            function d(a2) {
              return a2.map(function(a3) {
                return JSON.stringify(a3);
              }).join(",\n	");
            }
            e = a(5);
            b.exports = e("MaxRetryExceededError", function(a2, b2, e2, t) {
              this.message = "Exceeded the max retry count (" + a2 + ") for these paths: \n" + (b2 && "absolute: [\n	" + d(b2) + "\n]\n" || "") + (e2 && "relative: [\n	" + d(e2) + "\n]\n" || "") + (t && "optimized: [\n	" + d(t) + "\n]\n" || "");
            });
          },
          function(b, e) {
            b.exports = String.fromCharCode(30) + "f_";
          },
          function(b, e, a) {
            var d = a(11);
            b.exports = function(a2, b2, e2, t, l, p) {
              typeof l !== "number" && (l = 0.75);
              for (var c, f = t * l; l = b2.pop(); )
                e2 -= c = l.$size || 0, d(l, c, a2, p);
              if (e2 >= t) {
                for (b2 = a2["f_tail"]; e2 >= f && (l = b2); )
                  b2 = b2["f_prev"], e2 -= c = l.$size || 0, d(l, c, a2, p);
                a2["f_tail"] = l;
                l == null ? a2["f_head"] = void 0 : l["f_next"] = void 0;
              }
            };
          },
          function(b, e, a) {
            function d(a2, b2, c2) {
              p.call(this, a2);
              b2 && c2 && (this.type = a2, this.source = this, this.model = b2, this._args = c2);
            }
            function f(a2, b2, c2, d2, e2) {
              this.data = a2;
              this.errors = b2;
              this.operation = c2;
              this.progressive = d2;
              this.maxRetryCount = e2;
            }
            function c(a2, b2, c2, d2, e2, f2) {
              m.call(this, a2);
              this.data = b2;
              this.request = this.missing = null;
              this.started = false;
              this.retryCount = -1;
              this.errors = c2;
              this.errored = false;
              this.relative = null;
              this.hasValue = false;
              this.requested = this.fragments = null;
              this.completed = false;
              this.operation = d2;
              this.progressive = e2;
              this.maxRetryCount = f2;
            }
            function n(a2, b2, c2, d2) {
              b2 === "jsonGraph" && a2.paths && (a2.paths = u(a2.paths));
              try {
                ++c2.syncRefCount, d2.onNext(a2);
              } catch (v) {
                throw v;
              } finally {
                --c2.syncRefCount;
              }
            }
            function t(a2, b2) {
              try {
                throw b2;
              } catch (r) {
                m.prototype.onError.call(a2, r);
              }
            }
            function l(a2, b2) {
              for (var c2, d2, e2, g = Object.keys(b2), f2 = -1, k = g.length; ++f2 < k; )
                e2 = g[f2], e2 !== "f_meta" && (d2 = b2[e2], c2 = a2[e2], c2 !== d2 && (d2 && typeof d2 === "object" ? c2 === void 0 ? a2[e2] = d2 : l(c2, d2) : c2 === void 0 && (a2[e2] = d2)));
              return a2;
            }
            var p = a(55), m = a(14), q = a(93), x = a(3), u = a(36), h = a(53), w = a(91);
            b.exports = d;
            d.prototype = Object.create(p.prototype);
            d.prototype.lift = function(a2, b2) {
              b2 = new d(b2 || this);
              b2.type = this.type;
              b2.model = this.model;
              b2._args = this._args;
              b2.operator = a2;
              a2.data = a2.data || this.operator.data;
              a2.errors = a2.errors || this.operator.errors;
              a2.operation = a2.operation || this.operator.operation;
              a2.progressive = a2.progressive || this.operator.progressive;
              a2.maxRetryCount = a2.maxRetryCount || this.operator.maxRetryCount;
              return b2;
            };
            d.prototype.operator = function(a2) {
              return this._subscribe(a2);
            };
            d.prototype._subscribe = function(a2) {
              a2.onNext({
                type: this.type,
                args: this._args,
                model: this.model,
                version: this.model._root.version
              });
              a2.onCompleted();
              return a2;
            };
            d.prototype._toJSON = function(a2, b2) {
              a2 === void 0 && (a2 = {}, a2.__proto__ = x.prototype);
              return this.lift(new f(a2, b2 || this.operator.errors, "json", this.operator.progressive, this.operator.maxRetryCount), this.source);
            };
            d.prototype._toJSONG = function(a2, b2) {
              a2 === void 0 && (a2 = {}, a2.__proto__ = x.prototype);
              return this.lift(new f(a2, b2 || this.operator.errors, "jsonGraph", this.operator.progressive, this.operator.maxRetryCount), this.source);
            };
            d.prototype.retry = function(a2) {
              return this.lift(new f(this.operator.data, this.operator.errors, this.operator.operation, this.operator.progresive, a2), this.source);
            };
            d.prototype.progressively = function() {
              return this.lift(new f(this.operator.data, this.operator.errors, this.operator.operation, true, this.operator.maxRetryCount), this.source);
            };
            f.prototype.call = function(a2, b2) {
              return a2.subscribe(new c(b2, this.data, this.errors, this.operation, this.progressive));
            };
            c.prototype = Object.create(m.prototype);
            c.prototype.operations = {
              get: a(70),
              set: a(82),
              call: a(69),
              invalidate: a(80)
            };
            c.prototype.next = c.prototype.onNext = function(a2) {
              if (!this.started)
                this.args = a2.args, this.type = a2.type, this.model = a2.model, this.version = a2.version, this.maxRetryCount = this.maxRetryCount || this.model._root.maxRetryCount;
              else if (this.destination) {
                var b2, c2 = a2.type;
                a2 = a2.args || a2.paths;
                var d2 = this.data, e2 = this.model, f2 = this.errors, g = this.hasValue, h2 = this.operation, m2 = this.progressive, q2 = m2 && d2;
                e2._recycleJSON && this.type === "get" && (q2 = false);
                q2 && (d2 = {}, d2.__proto__ = x.prototype);
                if (a2 && a2.length) {
                  var p2 = this.operations[c2][h2](e2, a2, d2, m2 || !e2._source, this.retryCount === -1);
                  if (p2.error)
                    return t(this, p2.error);
                  f2 && p2.errors && f2.push.apply(f2, p2.errors);
                  if (b2 = p2.fragments)
                    a2 = p2.args, this.fragments = b2;
                  this.relative = p2.relative;
                  this.requested = p2.requested;
                  this.missing = b2 = p2.missing;
                  this.hasValue = g || (g = p2.hasValue);
                }
                this.completed = !b2 || !e2._source;
                c2 !== "set" && (this.args = a2, q2 && (this.data = l(d2, this.data)));
                m2 && g && d2 && (d2.json || d2.jsonGraph) && n(d2, h2, e2._root, this.destination);
              }
            };
            c.prototype.error = c.prototype.onError = function(a2) {
              if (a2 instanceof h)
                return m.prototype.onError.call(this, a2);
              this.errored = true;
              this.onCompleted(a2);
            };
            c.prototype.complete = c.prototype.onCompleted = function(a2) {
              if (this.destination) {
                var b2, c2;
                if (!this.started && (this.started = true))
                  this.onNext(this);
                else if (c2 = this.errored)
                  this.onNext({ type: "get", paths: this.relative });
                if (c2 || this.completed)
                  return !this.progressive && this.hasValue && ((b2 = this.data) && b2.json || b2.jsonGraph) && n(b2, this.operation, this.model._root, this.destination), b2 = this.errors, c2 || a2 || b2 && b2.length ? t(this, b2.length && b2 || a2) : m.prototype.onCompleted.call(this);
                if (++this.retryCount >= this.maxRetryCount)
                  return t(this, new w(this.retryCount, this.requested, this.relative, this.missing));
                this.request = this.model._root.requests[this.type](this.model, this.missing, this.relative, this.fragments).subscribe(this);
              }
            };
            c.prototype.dispose = c.prototype.unsubscribe = function() {
              var a2 = this.model, b2 = this.version, c2 = this.request;
              this.errors = this.model = this.data = this.args = null;
              this.completed = this.hasValue = this.started = this.errored = false;
              m.prototype.dispose.call(this);
              c2 && (this.request = null, c2.dispose());
              a2 && (a2 = a2._root, c2 = a2.cache, 0 >= a2.syncRefCount && b2 !== a2.version && (c2 && q(a2, a2.expired, c2.$size || 0, a2.maxSize, a2.collectRatio, a2.version), (b2 = a2.onChangesCompleted) && b2.call(a2.topLevelModel)));
            };
          },
          function(b, e, a) {
            function d(a2) {
              l.call(this, []);
              this.modelRoot = a2;
            }
            function f(a2, b2, c2, d2, e2) {
              this.queue = a2;
              this.dataSource = b2;
              this.scheduler = c2;
              this.requested = d2;
              this.optimized = e2;
            }
            var c = a(55), n = a(96), t = a(14), l = a(15), p = a(56);
            b.exports = d;
            d.prototype = Object.create(l.prototype);
            d.prototype.set = function(a2, b2, d2, e2) {
              var f2 = this;
              return new c(function(c2) {
                var g = new n("set", f2, a2._source, new p());
                c2 = g.subscribe(new t(c2, g));
                f2.add(g);
                g.data = e2.jsonGraph;
                g.requested.push(d2);
                g.optimized.push(b2);
                g.connect();
                return c2;
              });
            };
            d.prototype.call = function(a2, b2, d2, e2) {
              var f2 = this;
              return new c(function(b3) {
                var c2 = new n("call", f2, a2._source, new p());
                b3 = c2.subscribe(new t(b3, c2));
                f2.add(c2);
                c2.data = e2;
                c2.boundPath = a2._path;
                c2.connect();
                return b3;
              });
            };
            d.prototype.get = function(a2, b2, c2) {
              return new f(this, a2._source, a2._scheduler, c2, b2);
            };
            f.prototype.subscribe = function(a2) {
              for (var b2, c2 = this.queue, d2 = this.dataSource, e2 = this.requested, f2 = this.optimized, g = this.scheduler, k = -1, m = c2.subscriptions, p2 = m.length, v = new l([], a2); ++k < p2 && (b2 = m[k], b2.type !== "get" || ((b2 = b2.batch(e2, f2, e2 = [], f2 = [])) && v.add(b2.subscribe(new t(a2, b2))), f2.length)); )
                ;
              f2.length && (b2 = m[k] = new n("get", c2, d2, g).batch(e2, f2), v.add(b2.subscribe(new t(a2, b2))), b2.connect());
              return v;
            };
          },
          function(b, e, a) {
            function d(a2, b2, c2, d2) {
              t.call(this, [], b2);
              this.trees = [];
              this.type = a2;
              this.data = null;
              this.responded = this.active = false;
              this.paths = null;
              this.requested = [];
              this.optimized = [];
              this.disposable = null;
              this.dataSource = c2;
              this.scheduler = d2;
            }
            function f() {
              var a2 = this.paths = x(h(this.optimized.reduce(function(a3, b3) {
                return u(b3, a3);
              }, {})));
              this.trees = this.optimized.map(function(a3) {
                return h(u(a3));
              });
              this.active = true;
              try {
                switch (this.type) {
                  case "get":
                    var b2 = this.dataSource.get(a2);
                    break;
                  case "set":
                    b2 = this.dataSource.set({ paths: a2, jsonGraph: this.data });
                    break;
                  case "call":
                    b2 = this.dataSource.call.apply(this.dataSource, this.data);
                }
                this.disposable = b2.subscribe(this);
              } catch (r) {
                this.disposable = {}, t.prototype.onError.call(this, new l(r));
              }
            }
            function c(a2, b2) {
              var c2;
              if (!a2 || (c2 = a2.length) === 0)
                return b2;
              var d2 = [], e2 = -1, f2 = -1, g = b2.length;
              a:
                for (; ++f2 < g; ) {
                  var k = b2[f2];
                  if (k.length > c2) {
                    var h2 = 0;
                    do
                      if (k[h2] !== a2[h2])
                        continue a;
                    while (++h2 < c2);
                    d2[++e2] = k.slice(c2);
                  }
                }
              return d2;
            }
            var n = Array.isArray, t = a(97);
            a(14);
            a(15);
            var l = a(53), p = a(18), m = a(30), q = a(28), x = a(39), u = a(37), h = a(38), w = a(63);
            b.exports = d;
            d.prototype = Object.create(t.prototype);
            d.prototype.next = d.prototype.onNext = function(a2) {
              var b2 = this.parent;
              if (b2) {
                this.responded = true;
                var d2 = false, e2 = a2.jsonGraph, f2 = this.boundPath;
                b2 = b2.modelRoot;
                var g = a2.invalidated, h2 = a2.paths || this.paths, n2 = this.requested.slice(0);
                a2 = this.observers.slice(0);
                var l2 = b2.onChange;
                g && g.length && (d2 = q({ _root: b2, _path: [] }, g, false));
                h2 && h2.length && e2 && typeof e2 === "object" && (e2 = p({ _root: b2 }, [{ paths: h2, jsonGraph: e2 }], b2.errorSelector, b2.comparator, false), h2 = e2[0], d2 = d2 || e2[2]);
                a2.forEach(function(a3, b3) {
                  a3.onNext({ type: "get", paths: n2[b3] || c(f2, h2) });
                });
                d2 && l2 && l2.call(b2.topLevelModel);
              }
            };
            d.prototype.error = d.prototype.onError = function(a2) {
              var b2 = this.parent;
              if (b2) {
                this.responded === false && (this.responded = true, b2.remove(this));
                a2 = a2 || {};
                a2 = a2 instanceof Error ? { $type: "error", value: { message: a2.message } } : a2.$type === "error" && a2 || { $type: "error", value: a2 };
                b2 = b2.modelRoot;
                var c2 = x(h(this.requested.reduce(function(a3, b3) {
                  return u(!n(b3[0]) && n(b3[0].$keys) ? b3[0] : b3, a3);
                }, {}))).map(function(b3) {
                  return { path: b3, value: a2 };
                });
                c2.length && m({ _root: b2, _path: [] }, c2, b2.errorSelector, b2.comparator, false);
                t.prototype.onError.call(this, a2);
              }
            };
            d.prototype.complete = d.prototype.onCompleted = function() {
              if (this.responded === false)
                this.onNext({});
              t.prototype.onCompleted.call(this);
            };
            d.prototype.remove = function(a2) {
              a2 = this.subscriptions.indexOf(a2);
              ~a2 && (this.trees.splice(a2, 1), this.requested.splice(a2, 1), this.optimized.splice(a2, 1), this.observers.splice(a2, 1), this.subscriptions.splice(a2, 1));
              this.subscriptions.length === 0 && this.dispose();
              return this;
            };
            d.prototype.dispose = d.prototype.unsubscribe = function() {
              this.trees = [];
              this.paths = this.data = null;
              this.active = false;
              this.boundPath = null;
              this.requested = [];
              this.optimized = [];
              var a2 = this.parent;
              a2 && (this.parent = null, a2.remove(this));
              if (a2 = this.disposable)
                this.disposable = null, a2.dispose ? a2.dispose() : a2.unsubscribe && a2.unsubscribe();
              t.prototype.dispose.call(this);
            };
            d.prototype.connect = function() {
              if (!this.active && !this.disposable) {
                var a2 = this.scheduler.schedule(f.bind(this));
                this.disposable || (this.disposable = a2);
              }
              return this;
            };
            d.prototype.batch = function(a2, b2, c2, d2) {
              if (this.active) {
                var e2 = [], f2 = [], g = this.trees, k = -1, l2 = -1, n2 = -1, m2 = -1, p2 = -1, q2 = g.length, t2 = b2.length, r = a2.length - 1;
                a:
                  for (; ++k < t2; ) {
                    for (var x2 = -1, B = b2[k], P = B.length; ++x2 < q2; ) {
                      var H = g[x2][P];
                      if (H && w(H, B, 0, P)) {
                        f2[++m2] = B;
                        p2 < r && (e2[++p2] = a2[k < r ? k : r]);
                        continue a;
                      }
                    }
                    d2[++l2] = B;
                    n2 < r && (c2[++n2] = a2[k < r ? k : r]);
                  }
                return ~m2 ? (this.requested.push(e2), this.optimized.push(f2), this.trees.push(h(u(f2))), this) : null;
              }
              this.trees.push({});
              this.requested.push(a2);
              this.optimized.push(b2);
              return this;
            };
          },
          function(b, e, a) {
            function d(a2, b2) {
              f.call(this, null, b2);
              this.observers = a2 || [];
            }
            var f = a(14), c = a(15);
            b.exports = d;
            d.prototype = Object.create(f.prototype);
            d.prototype.onError = function(a2) {
              var b2 = this.observers.slice(0);
              this.dispose();
              b2.forEach(function(b3) {
                b3.onError(a2);
              });
            };
            d.prototype.onCompleted = function() {
              var a2 = this.observers.slice(0);
              this.dispose();
              a2.forEach(function(a3) {
                a3.onCompleted();
              });
            };
            d.prototype.subscribe = function(a2) {
              this.observers.push(a2);
              this.subscriptions.push(a2 = new c([a2], this));
              return a2;
            };
            d.prototype.dispose = d.prototype.unsubscribe = function() {
              this.observers = [];
            };
          },
          function(b, e) {
            function a(a2) {
              this.delay = a2;
            }
            var d = function(a2) {
              this.id = a2;
              this.disposed = false;
            };
            a.prototype.schedule = function(a2) {
              return new d(setTimeout(a2, this.delay));
            };
            d.prototype.dispose = d.prototype.unsubscribe = function() {
              this.disposed || (clearTimeout(this.id), this.id = null, this.disposed = true);
            };
            b.exports = a;
          },
          function(b, e, a) {
            var d = Array.isArray, f = a(20);
            b.exports = function(a2) {
              var b2 = a2;
              if (b2 && typeof b2 === "object") {
                b2 = d(a2) ? [] : {};
                for (var c in a2)
                  f(c) || (b2[c] = a2[c]);
              }
              return b2;
            };
          },
          function(b, e, a) {
            var d = a(6);
            b.exports = function(a2) {
              return d(a2) && a2.$expires || void 0;
            };
          },
          function(b, e, a) {
            var d = a(6);
            b.exports = function(a2, b2) {
              a2 = d(a2) && a2.$type || void 0;
              return b2 && a2 ? "branch" : a2;
            };
          },
          function(b, e, a) {
            var d = Array.isArray, f = a(6);
            b.exports = function(a2) {
              return f(a2) && (d(a2.path) || typeof a2.path === "string");
            };
          },
          function(b, e, a) {
            b.exports = a(104);
          },
          function(b, e, a) {
            var d = a(35);
            b = a(106)(b);
            Object.defineProperty(e, "__esModule", { value: true });
            a = (a = a(105)) && a.__esModule ? a : { "default": a };
            d = typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof d !== "undefined" ? d : b;
            d = (0, a["default"])(d);
            e["default"] = d;
          },
          function(b, e, a) {
            Object.defineProperty(e, "__esModule", { value: true });
            e["default"] = function(a2) {
              var b2 = a2.Symbol;
              typeof b2 === "function" ? b2.observable ? a2 = b2.observable : (a2 = b2("observable"), b2.observable = a2) : a2 = "@@observable";
              return a2;
            };
          },
          function(b, e) {
            b.exports = function(a) {
              a.webpackPolyfill || (a.deprecate = function() {
              }, a.paths = [], a.children || (a.children = []), Object.defineProperty(a, "loaded", { enumerable: true, get: function() {
                return a.l;
              } }), Object.defineProperty(a, "id", { enumerable: true, get: function() {
                return a.i;
              } }), a.webpackPolyfill = 1);
              return a;
            };
          },
          function(b, e, a) {
            b.exports = a(61);
          }
        ]);
      });
    }
  });

  // ../../node_modules/@graphistry/falcor-path-syntax/src/TokenTypes.js
  var require_TokenTypes = __commonJS({
    "../../node_modules/@graphistry/falcor-path-syntax/src/TokenTypes.js"(exports, module) {
      var TokenTypes = {
        token: "token",
        dotSeparator: ".",
        commaSeparator: ",",
        openingBracket: "[",
        closingBracket: "]",
        openingBrace: "{",
        closingBrace: "}",
        escape: "\\",
        space: " ",
        colon: ":",
        quote: "quote",
        unknown: "unknown"
      };
      module.exports = TokenTypes;
    }
  });

  // ../../node_modules/@graphistry/falcor-path-syntax/src/tokenizer/index.js
  var require_tokenizer = __commonJS({
    "../../node_modules/@graphistry/falcor-path-syntax/src/tokenizer/index.js"(exports, module) {
      var TokenTypes = require_TokenTypes();
      var DOT_SEPARATOR = ".";
      var COMMA_SEPARATOR = ",";
      var OPENING_BRACKET = "[";
      var CLOSING_BRACKET = "]";
      var OPENING_BRACE = "{";
      var CLOSING_BRACE = "}";
      var COLON = ":";
      var ESCAPE = "\\";
      var DOUBLE_OUOTES = '"';
      var SINGE_OUOTES = "'";
      var TAB = "	";
      var SPACE = " ";
      var LINE_FEED = "\n";
      var CARRIAGE_RETURN = "\r";
      var SPECIAL_CHARACTERS = `\\'"[]., 	
\r`;
      var EXT_SPECIAL_CHARACTERS = `\\{}'"[]., :	
\r`;
      var Tokenizer = module.exports = function(string, ext) {
        this._string = string;
        this._idx = -1;
        this._extended = ext;
        this.parseString = "";
      };
      Tokenizer.prototype = {
        next: function() {
          var nextToken = this._nextToken ? this._nextToken : getNext(this._string, this._idx, this._extended);
          this._idx = nextToken.idx;
          this._nextToken = false;
          this.parseString += nextToken.token.token;
          return nextToken.token;
        },
        peek: function() {
          var nextToken = this._nextToken ? this._nextToken : getNext(this._string, this._idx, this._extended);
          this._nextToken = nextToken;
          return nextToken.token;
        }
      };
      Tokenizer.toNumber = function toNumber(x) {
        if (!isNaN(+x)) {
          return +x;
        }
        return NaN;
      };
      function toOutput(token, type, done) {
        return {
          token,
          done,
          type
        };
      }
      function getNext(string, idx, ext) {
        var output = false;
        var token = "";
        var specialChars = ext ? EXT_SPECIAL_CHARACTERS : SPECIAL_CHARACTERS;
        var done;
        do {
          done = idx + 1 >= string.length;
          if (done) {
            break;
          }
          var character = string[idx + 1];
          if (character !== void 0 && specialChars.indexOf(character) === -1) {
            token += character;
            ++idx;
            continue;
          } else if (token.length) {
            break;
          }
          ++idx;
          var type;
          switch (character) {
            case DOT_SEPARATOR:
              type = TokenTypes.dotSeparator;
              break;
            case COMMA_SEPARATOR:
              type = TokenTypes.commaSeparator;
              break;
            case OPENING_BRACKET:
              type = TokenTypes.openingBracket;
              break;
            case CLOSING_BRACKET:
              type = TokenTypes.closingBracket;
              break;
            case OPENING_BRACE:
              type = TokenTypes.openingBrace;
              break;
            case CLOSING_BRACE:
              type = TokenTypes.closingBrace;
              break;
            case TAB:
            case SPACE:
            case LINE_FEED:
            case CARRIAGE_RETURN:
              type = TokenTypes.space;
              break;
            case DOUBLE_OUOTES:
            case SINGE_OUOTES:
              type = TokenTypes.quote;
              break;
            case ESCAPE:
              type = TokenTypes.escape;
              break;
            case COLON:
              type = TokenTypes.colon;
              break;
            default:
              type = TokenTypes.unknown;
              break;
          }
          output = toOutput(character, type, false);
          break;
        } while (!done);
        if (!output && token.length) {
          output = toOutput(token, TokenTypes.token, false);
        }
        if (!output) {
          output = { done: true };
        }
        return {
          token: output,
          idx
        };
      }
    }
  });

  // ../../node_modules/@graphistry/falcor-path-syntax/src/exceptions/index.js
  var require_exceptions = __commonJS({
    "../../node_modules/@graphistry/falcor-path-syntax/src/exceptions/index.js"(exports, module) {
      module.exports = {
        indexer: {
          nested: "Indexers cannot be nested.",
          needQuotes: "unquoted indexers must be numeric.",
          empty: "cannot have empty indexers.",
          leadingDot: "Indexers cannot have leading dots.",
          leadingComma: "Indexers cannot have leading comma.",
          requiresComma: "Indexers require commas between indexer args.",
          routedTokens: "Only one token can be used per indexer when specifying routed tokens."
        },
        range: {
          precedingNaN: "ranges must be preceded by numbers.",
          suceedingNaN: "ranges must be suceeded by numbers."
        },
        routed: {
          invalid: "Invalid routed token.  only integers|ranges|keys are supported."
        },
        quote: {
          empty: "cannot have empty quoted keys.",
          illegalEscape: "Invalid escape character.  Only quotes are escapable."
        },
        unexpectedToken: "Unexpected token.",
        invalidIdentifier: "Invalid Identifier.",
        invalidPath: "Please provide a valid path.",
        throwError: function(err, tokenizer, token) {
          if (token) {
            throw err + " -- " + tokenizer.parseString + " with next token: " + token;
          }
          throw err + " -- " + tokenizer.parseString;
        }
      };
    }
  });

  // ../../node_modules/@graphistry/falcor-path-syntax/src/parse-tree/range.js
  var require_range = __commonJS({
    "../../node_modules/@graphistry/falcor-path-syntax/src/parse-tree/range.js"(exports, module) {
      var Tokenizer = require_tokenizer();
      var TokenTypes = require_TokenTypes();
      var E = require_exceptions();
      module.exports = function range(tokenizer, openingToken, state, out) {
        var token = tokenizer.peek();
        var dotCount = 1;
        var done = false;
        var inclusive = true;
        var idx = state.indexer.length - 1;
        var from2 = Tokenizer.toNumber(state.indexer[idx]);
        var to;
        if (isNaN(from2)) {
          E.throwError(E.range.precedingNaN, tokenizer);
        }
        while (!done && !token.done) {
          switch (token.type) {
            case TokenTypes.dotSeparator:
              if (dotCount === 3) {
                E.throwError(E.unexpectedToken, tokenizer);
              }
              ++dotCount;
              if (dotCount === 3) {
                inclusive = false;
              }
              break;
            case TokenTypes.token:
              to = Tokenizer.toNumber(tokenizer.next().token);
              if (isNaN(to)) {
                E.throwError(E.range.suceedingNaN, tokenizer);
              }
              done = true;
              break;
            default:
              done = true;
              break;
          }
          if (!done) {
            tokenizer.next();
            token = tokenizer.peek();
          } else {
            break;
          }
        }
        state.indexer[idx] = { from: from2, to: inclusive ? to : to - 1 };
      };
    }
  });

  // ../../node_modules/@graphistry/falcor-path-syntax/src/parse-tree/quote.js
  var require_quote = __commonJS({
    "../../node_modules/@graphistry/falcor-path-syntax/src/parse-tree/quote.js"(exports, module) {
      var TokenTypes = require_TokenTypes();
      var E = require_exceptions();
      var quoteE = E.quote;
      module.exports = function quote(tokenizer, openingToken, state, out) {
        var token = tokenizer.next();
        var innerToken = "";
        var openingQuote = openingToken.token;
        var escaping = false;
        var done = false;
        while (!token.done) {
          switch (token.type) {
            case TokenTypes.token:
            case TokenTypes.space:
            case TokenTypes.dotSeparator:
            case TokenTypes.commaSeparator:
            case TokenTypes.openingBracket:
            case TokenTypes.closingBracket:
            case TokenTypes.openingBrace:
            case TokenTypes.closingBrace:
              if (escaping) {
                E.throwError(quoteE.illegalEscape, tokenizer);
              }
              innerToken += token.token;
              break;
            case TokenTypes.quote:
              if (escaping) {
                innerToken += token.token;
                escaping = false;
              } else if (token.token !== openingQuote) {
                innerToken += token.token;
              } else {
                done = true;
              }
              break;
            case TokenTypes.escape:
              escaping = true;
              break;
            default:
              E.throwError(E.unexpectedToken, tokenizer);
          }
          if (done) {
            break;
          }
          token = tokenizer.next();
        }
        if (innerToken.length === 0) {
          E.throwError(quoteE.empty, tokenizer);
        }
        state.indexer[state.indexer.length] = innerToken;
      };
    }
  });

  // ../../node_modules/@graphistry/falcor-path-syntax/src/RoutedTokens.js
  var require_RoutedTokens = __commonJS({
    "../../node_modules/@graphistry/falcor-path-syntax/src/RoutedTokens.js"(exports, module) {
      module.exports = {
        integers: "integers",
        ranges: "ranges",
        keys: "keys"
      };
    }
  });

  // ../../node_modules/@graphistry/falcor-path-syntax/src/parse-tree/routed.js
  var require_routed = __commonJS({
    "../../node_modules/@graphistry/falcor-path-syntax/src/parse-tree/routed.js"(exports, module) {
      var TokenTypes = require_TokenTypes();
      var RoutedTokens = require_RoutedTokens();
      var E = require_exceptions();
      var routedE = E.routed;
      module.exports = function routed(tokenizer, openingToken, state, out) {
        var routeToken = tokenizer.next();
        var named = false;
        var name = "";
        switch (routeToken.token) {
          case RoutedTokens.integers:
          case RoutedTokens.ranges:
          case RoutedTokens.keys:
            break;
          default:
            E.throwError(routedE.invalid, tokenizer);
            break;
        }
        var next = tokenizer.next();
        if (next.type === TokenTypes.colon) {
          named = true;
          next = tokenizer.next();
          while (next.type === TokenTypes.space) {
            next = tokenizer.next();
          }
          if (next.type !== TokenTypes.token) {
            E.throwError(routedE.invalid, tokenizer);
          }
          name = next.token;
          next = tokenizer.next();
          while (next.type === TokenTypes.space) {
            next = tokenizer.next();
          }
        }
        if (next.type === TokenTypes.closingBrace) {
          var outputToken = {
            type: routeToken.token,
            named,
            name
          };
          state.indexer[state.indexer.length] = outputToken;
        } else {
          E.throwError(routedE.invalid, tokenizer);
        }
      };
    }
  });

  // ../../node_modules/@graphistry/falcor-path-syntax/src/parse-tree/indexer.js
  var require_indexer = __commonJS({
    "../../node_modules/@graphistry/falcor-path-syntax/src/parse-tree/indexer.js"(exports, module) {
      var TokenTypes = require_TokenTypes();
      var E = require_exceptions();
      var idxE = E.indexer;
      var range = require_range();
      var quote = require_quote();
      var routed = require_routed();
      module.exports = function indexer(tokenizer, openingToken, state, out) {
        var token = tokenizer.next();
        var done = false;
        var allowedMaxLength = 1;
        var routedIndexer = false;
        state.indexer = [];
        while (!token.done) {
          switch (token.type) {
            case TokenTypes.token:
            case TokenTypes.quote:
              if (state.indexer.length === allowedMaxLength) {
                E.throwError(idxE.requiresComma, tokenizer);
              }
              break;
          }
          switch (token.type) {
            case TokenTypes.openingBrace:
              routedIndexer = true;
              routed(tokenizer, token, state, out);
              break;
            case TokenTypes.token:
              var t = +token.token;
              if (isNaN(t)) {
                E.throwError(idxE.needQuotes, tokenizer);
              }
              state.indexer[state.indexer.length] = t;
              break;
            case TokenTypes.dotSeparator:
              if (!state.indexer.length) {
                E.throwError(idxE.leadingDot, tokenizer);
              }
              range(tokenizer, token, state, out);
              break;
            case TokenTypes.space:
              break;
            case TokenTypes.closingBracket:
              done = true;
              break;
            case TokenTypes.quote:
              quote(tokenizer, token, state, out);
              break;
            case TokenTypes.openingBracket:
              E.throwError(idxE.nested, tokenizer);
              break;
            case TokenTypes.commaSeparator:
              ++allowedMaxLength;
              break;
            default:
              E.throwError(E.unexpectedToken, tokenizer);
              break;
          }
          if (done) {
            break;
          }
          token = tokenizer.next();
        }
        if (state.indexer.length === 0) {
          E.throwError(idxE.empty, tokenizer);
        }
        if (state.indexer.length > 1 && routedIndexer) {
          E.throwError(idxE.routedTokens, tokenizer);
        }
        if (state.indexer.length === 1) {
          state.indexer = state.indexer[0];
        }
        out[out.length] = state.indexer;
        state.indexer = void 0;
      };
    }
  });

  // ../../node_modules/@graphistry/falcor-path-syntax/src/parse-tree/head.js
  var require_head = __commonJS({
    "../../node_modules/@graphistry/falcor-path-syntax/src/parse-tree/head.js"(exports, module) {
      var TokenTypes = require_TokenTypes();
      var E = require_exceptions();
      var indexer = require_indexer();
      module.exports = function head(tokenizer) {
        var token = tokenizer.next();
        var state = {};
        var out = [];
        while (!token.done) {
          switch (token.type) {
            case TokenTypes.token:
              var first2 = +token.token[0];
              if (!isNaN(first2)) {
                E.throwError(E.invalidIdentifier, tokenizer);
              }
              out[out.length] = token.token;
              break;
            case TokenTypes.dotSeparator:
              if (out.length === 0) {
                E.throwError(E.unexpectedToken, tokenizer);
              }
              break;
            case TokenTypes.space:
              break;
            case TokenTypes.openingBracket:
              indexer(tokenizer, token, state, out);
              break;
            default:
              E.throwError(E.unexpectedToken, tokenizer);
              break;
          }
          token = tokenizer.next();
        }
        if (out.length === 0) {
          E.throwError(E.invalidPath, tokenizer);
        }
        return out;
      };
    }
  });

  // ../../node_modules/@graphistry/falcor-path-syntax/src/index.js
  var require_src = __commonJS({
    "../../node_modules/@graphistry/falcor-path-syntax/src/index.js"(exports, module) {
      var Tokenizer = require_tokenizer();
      var head = require_head();
      var RoutedTokens = require_RoutedTokens();
      var parser = function parser2(string, extendedRules) {
        return head(new Tokenizer(string, extendedRules));
      };
      module.exports = parser;
      parser.fromPathsOrPathValues = function(paths, ext) {
        if (!paths) {
          return [];
        }
        var out = [];
        for (var i = 0, len = paths.length; i < len; i++) {
          if (typeof paths[i] === "string") {
            out[i] = parser(paths[i], ext);
          } else if (typeof paths[i].path === "string") {
            out[i] = {
              path: parser(paths[i].path, ext),
              value: paths[i].value
            };
          } else {
            out[i] = paths[i];
          }
        }
        return out;
      };
      parser.fromPath = function(path, ext) {
        if (!path) {
          return [];
        }
        if (typeof path === "string") {
          return parser(path, ext);
        }
        return path;
      };
      parser.RoutedTokens = RoutedTokens;
    }
  });

  // ../../node_modules/@graphistry/falcor-model-rxjs/lib/Model.js
  var require_Model = __commonJS({
    "../../node_modules/@graphistry/falcor-model-rxjs/lib/Model.js"(exports) {
      "use strict";
      var _setPrototypeOf = require_set_prototype_of2();
      var _setPrototypeOf2 = _interopRequireDefault(_setPrototypeOf);
      var _create = require_create2();
      var _create2 = _interopRequireDefault(_create);
      var _from = require_from2();
      var _from2 = _interopRequireDefault(_from);
      var _getPrototypeOf = require_get_prototype_of2();
      var _getPrototypeOf2 = _interopRequireDefault(_getPrototypeOf);
      var _getOwnPropertyDescriptor = require_get_own_property_descriptor2();
      var _getOwnPropertyDescriptor2 = _interopRequireDefault(_getOwnPropertyDescriptor);
      var _defineProperty = require_define_property2();
      var _defineProperty2 = _interopRequireDefault(_defineProperty);
      Object.defineProperty(exports, "__esModule", {
        value: true
      });
      exports.Model = void 0;
      var _createClass = function() {
        function defineProperties(target, props) {
          for (var i = 0; i < props.length; i++) {
            var descriptor = props[i];
            descriptor.enumerable = descriptor.enumerable || false;
            descriptor.configurable = true;
            if ("value" in descriptor)
              descriptor.writable = true;
            (0, _defineProperty2.default)(target, descriptor.key, descriptor);
          }
        }
        return function(Constructor, protoProps, staticProps) {
          if (protoProps)
            defineProperties(Constructor.prototype, protoProps);
          if (staticProps)
            defineProperties(Constructor, staticProps);
          return Constructor;
        };
      }();
      var _get = function get(object, property, receiver) {
        if (object === null)
          object = Function.prototype;
        var desc = (0, _getOwnPropertyDescriptor2.default)(object, property);
        if (desc === void 0) {
          var parent = (0, _getPrototypeOf2.default)(object);
          if (parent === null) {
            return void 0;
          } else {
            return get(parent, property, receiver);
          }
        } else if ("value" in desc) {
          return desc.value;
        } else {
          var getter = desc.get;
          if (getter === void 0) {
            return void 0;
          }
          return getter.call(receiver);
        }
      };
      function _interopRequireDefault(obj) {
        return obj && obj.__esModule ? obj : { default: obj };
      }
      require_fromPromise2();
      var _Observable2 = require_Observable();
      var _falcor = require_falcor_all_min();
      var _falcorPathSyntax = require_src();
      function _toConsumableArray(arr) {
        if (Array.isArray(arr)) {
          for (var i = 0, arr2 = Array(arr.length); i < arr.length; i++) {
            arr2[i] = arr[i];
          }
          return arr2;
        } else {
          return (0, _from2.default)(arr);
        }
      }
      function _classCallCheck(instance, Constructor) {
        if (!(instance instanceof Constructor)) {
          throw new TypeError("Cannot call a class as a function");
        }
      }
      function _possibleConstructorReturn(self2, call) {
        if (!self2) {
          throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
        }
        return call && (typeof call === "object" || typeof call === "function") ? call : self2;
      }
      function _inherits(subClass, superClass) {
        if (typeof superClass !== "function" && superClass !== null) {
          throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
        }
        subClass.prototype = (0, _create2.default)(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
        if (superClass)
          _setPrototypeOf2.default ? (0, _setPrototypeOf2.default)(subClass, superClass) : subClass.__proto__ = superClass;
      }
      var Model2 = function(_FalcorModel) {
        _inherits(Model3, _FalcorModel);
        function Model3() {
          _classCallCheck(this, Model3);
          return _possibleConstructorReturn(this, (Model3.__proto__ || (0, _getPrototypeOf2.default)(Model3)).apply(this, arguments));
        }
        _createClass(Model3, [{
          key: "get",
          value: function get() {
            for (var _len = arguments.length, getArgs = Array(_len), _key = 0; _key < _len; _key++) {
              getArgs[_key] = arguments[_key];
            }
            return new ObservableModelResponse(_get(Model3.prototype.__proto__ || (0, _getPrototypeOf2.default)(Model3.prototype), "get", this).apply(this, (0, _falcorPathSyntax.fromPathsOrPathValues)(getArgs)));
          }
        }, {
          key: "set",
          value: function set() {
            for (var _len2 = arguments.length, setArgs = Array(_len2), _key2 = 0; _key2 < _len2; _key2++) {
              setArgs[_key2] = arguments[_key2];
            }
            return new ObservableModelResponse(_get(Model3.prototype.__proto__ || (0, _getPrototypeOf2.default)(Model3.prototype), "set", this).apply(this, (0, _falcorPathSyntax.fromPathsOrPathValues)(setArgs)));
          }
        }, {
          key: "call",
          value: function call(fnPath, fnArgs, refPaths, thisPaths) {
            fnPath = (0, _falcorPathSyntax.fromPath)(fnPath);
            refPaths = refPaths && (0, _falcorPathSyntax.fromPathsOrPathValues)(refPaths) || [];
            thisPaths = thisPaths && (0, _falcorPathSyntax.fromPathsOrPathValues)(thisPaths) || [];
            return new ObservableModelResponse(_get(Model3.prototype.__proto__ || (0, _getPrototypeOf2.default)(Model3.prototype), "call", this).call(this, fnPath, fnArgs, refPaths, thisPaths));
          }
        }, {
          key: "invalidate",
          value: function invalidate() {
            for (var _len3 = arguments.length, invalidateArgs = Array(_len3), _key3 = 0; _key3 < _len3; _key3++) {
              invalidateArgs[_key3] = arguments[_key3];
            }
            return _Observable2.Observable.fromPromise(_get(Model3.prototype.__proto__ || (0, _getPrototypeOf2.default)(Model3.prototype), "invalidate", this).apply(this, (0, _falcorPathSyntax.fromPathsOrPathValues)(invalidateArgs)));
          }
        }, {
          key: "getItems",
          value: function getItems() {
            var _this2 = this;
            var thisPathsSelector = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : function() {
              return [["length"]];
            };
            var restPathsSelector = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : function(_ref) {
              var length = _ref.json.length;
              return [];
            };
            var thisPaths = (0, _falcorPathSyntax.fromPathsOrPathValues)([].concat(thisPathsSelector(this)));
            return thisPaths.length === 0 ? _Observable2.Observable.empty() : this.get.apply(this, _toConsumableArray(thisPaths)).mergeMap(function(result) {
              var restPaths = (0, _falcorPathSyntax.fromPathsOrPathValues)([].concat(restPathsSelector(result)));
              return restPaths.length === 0 ? _Observable2.Observable.of(result) : _this2.get.apply(_this2, _toConsumableArray(thisPaths.concat(restPaths)));
            });
          }
        }, {
          key: "preload",
          value: function preload() {
            for (var _len4 = arguments.length, preloadArgs = Array(_len4), _key4 = 0; _key4 < _len4; _key4++) {
              preloadArgs[_key4] = arguments[_key4];
            }
            return new ObservableModelResponse(_get(Model3.prototype.__proto__ || (0, _getPrototypeOf2.default)(Model3.prototype), "preload", this).apply(this, (0, _falcorPathSyntax.fromPathsOrPathValues)(preloadArgs)));
          }
        }, {
          key: "getValue",
          value: function getValue() {
            for (var _len5 = arguments.length, getValueArgs = Array(_len5), _key5 = 0; _key5 < _len5; _key5++) {
              getValueArgs[_key5] = arguments[_key5];
            }
            return new ObservableModelResponse(_get(Model3.prototype.__proto__ || (0, _getPrototypeOf2.default)(Model3.prototype), "getValue", this).apply(this, (0, _falcorPathSyntax.fromPathsOrPathValues)(getValueArgs)));
          }
        }, {
          key: "setValue",
          value: function setValue() {
            for (var _len6 = arguments.length, setValueArgs = Array(_len6), _key6 = 0; _key6 < _len6; _key6++) {
              setValueArgs[_key6] = arguments[_key6];
            }
            return new ObservableModelResponse(_get(Model3.prototype.__proto__ || (0, _getPrototypeOf2.default)(Model3.prototype), "setValue", this).apply(this, (0, _falcorPathSyntax.fromPathsOrPathValues)(setValueArgs)));
          }
        }, {
          key: "_clone",
          value: function _clone(opts) {
            return new Model3(_get(Model3.prototype.__proto__ || (0, _getPrototypeOf2.default)(Model3.prototype), "_clone", this).call(this, opts));
          }
        }]);
        return Model3;
      }(_falcor.Model);
      var ObservableModelResponse = function(_Observable) {
        _inherits(ObservableModelResponse2, _Observable);
        function ObservableModelResponse2(source, operator) {
          _classCallCheck(this, ObservableModelResponse2);
          if (typeof source !== "function") {
            var _this3 = _possibleConstructorReturn(this, (ObservableModelResponse2.__proto__ || (0, _getPrototypeOf2.default)(ObservableModelResponse2)).call(this));
            source && (_this3.source = source);
            operator && (_this3.operator = operator);
          } else {
            var _this3 = _possibleConstructorReturn(this, (ObservableModelResponse2.__proto__ || (0, _getPrototypeOf2.default)(ObservableModelResponse2)).call(this, source));
          }
          return _possibleConstructorReturn(_this3);
        }
        _createClass(ObservableModelResponse2, [{
          key: "lift",
          value: function lift(operator) {
            return new ObservableModelResponse2(this, operator);
          }
        }, {
          key: "_toJSONG",
          value: function _toJSONG() {
            return new ObservableModelResponse2(this.source._toJSONG());
          }
        }, {
          key: "progressively",
          value: function progressively() {
            return new ObservableModelResponse2(this.source.progressively());
          }
        }]);
        return ObservableModelResponse2;
      }(_Observable2.Observable);
      exports.Model = Model2;
      exports.default = Model2;
    }
  });

  // ../../node_modules/core-js/library/modules/_object-gops.js
  var require_object_gops = __commonJS({
    "../../node_modules/core-js/library/modules/_object-gops.js"(exports) {
      exports.f = Object.getOwnPropertySymbols;
    }
  });

  // ../../node_modules/core-js/library/modules/_object-assign.js
  var require_object_assign = __commonJS({
    "../../node_modules/core-js/library/modules/_object-assign.js"(exports, module) {
      "use strict";
      var DESCRIPTORS = require_descriptors();
      var getKeys2 = require_object_keys();
      var gOPS = require_object_gops();
      var pIE = require_object_pie();
      var toObject = require_to_object();
      var IObject = require_iobject();
      var $assign = Object.assign;
      module.exports = !$assign || require_fails()(function() {
        var A = {};
        var B = {};
        var S = Symbol();
        var K = "abcdefghijklmnopqrst";
        A[S] = 7;
        K.split("").forEach(function(k) {
          B[k] = k;
        });
        return $assign({}, A)[S] != 7 || Object.keys($assign({}, B)).join("") != K;
      }) ? function assign(target, source) {
        var T = toObject(target);
        var aLen = arguments.length;
        var index = 1;
        var getSymbols = gOPS.f;
        var isEnum = pIE.f;
        while (aLen > index) {
          var S = IObject(arguments[index++]);
          var keys = getSymbols ? getKeys2(S).concat(getSymbols(S)) : getKeys2(S);
          var length = keys.length;
          var j = 0;
          var key;
          while (length > j) {
            key = keys[j++];
            if (!DESCRIPTORS || isEnum.call(S, key))
              T[key] = S[key];
          }
        }
        return T;
      } : $assign;
    }
  });

  // ../../node_modules/core-js/library/modules/es6.object.assign.js
  var require_es6_object_assign = __commonJS({
    "../../node_modules/core-js/library/modules/es6.object.assign.js"() {
      var $export = require_export();
      $export($export.S + $export.F, "Object", { assign: require_object_assign() });
    }
  });

  // ../../node_modules/core-js/library/fn/object/assign.js
  var require_assign = __commonJS({
    "../../node_modules/core-js/library/fn/object/assign.js"(exports, module) {
      require_es6_object_assign();
      module.exports = require_core().Object.assign;
    }
  });

  // ../../node_modules/babel-runtime/core-js/object/assign.js
  var require_assign2 = __commonJS({
    "../../node_modules/babel-runtime/core-js/object/assign.js"(exports, module) {
      module.exports = { "default": require_assign(), __esModule: true };
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/max.js
  var require_max = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/max.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.default = "ffffffff-ffff-ffff-ffff-ffffffffffff";
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/nil.js
  var require_nil = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/nil.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.default = "00000000-0000-0000-0000-000000000000";
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/regex.js
  var require_regex = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/regex.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.default = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/i;
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/validate.js
  var require_validate = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/validate.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var regex_js_1 = require_regex();
      function validate(uuid) {
        return typeof uuid === "string" && regex_js_1.default.test(uuid);
      }
      exports.default = validate;
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/parse.js
  var require_parse = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/parse.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var validate_js_1 = require_validate();
      function parse(uuid) {
        if (!(0, validate_js_1.default)(uuid)) {
          throw TypeError("Invalid UUID");
        }
        let v;
        return Uint8Array.of((v = parseInt(uuid.slice(0, 8), 16)) >>> 24, v >>> 16 & 255, v >>> 8 & 255, v & 255, (v = parseInt(uuid.slice(9, 13), 16)) >>> 8, v & 255, (v = parseInt(uuid.slice(14, 18), 16)) >>> 8, v & 255, (v = parseInt(uuid.slice(19, 23), 16)) >>> 8, v & 255, (v = parseInt(uuid.slice(24, 36), 16)) / 1099511627776 & 255, v / 4294967296 & 255, v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255);
      }
      exports.default = parse;
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/stringify.js
  var require_stringify = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/stringify.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.unsafeStringify = void 0;
      var validate_js_1 = require_validate();
      var byteToHex = [];
      for (let i = 0; i < 256; ++i) {
        byteToHex.push((i + 256).toString(16).slice(1));
      }
      function unsafeStringify(arr, offset = 0) {
        return (byteToHex[arr[offset + 0]] + byteToHex[arr[offset + 1]] + byteToHex[arr[offset + 2]] + byteToHex[arr[offset + 3]] + "-" + byteToHex[arr[offset + 4]] + byteToHex[arr[offset + 5]] + "-" + byteToHex[arr[offset + 6]] + byteToHex[arr[offset + 7]] + "-" + byteToHex[arr[offset + 8]] + byteToHex[arr[offset + 9]] + "-" + byteToHex[arr[offset + 10]] + byteToHex[arr[offset + 11]] + byteToHex[arr[offset + 12]] + byteToHex[arr[offset + 13]] + byteToHex[arr[offset + 14]] + byteToHex[arr[offset + 15]]).toLowerCase();
      }
      exports.unsafeStringify = unsafeStringify;
      function stringify(arr, offset = 0) {
        const uuid = unsafeStringify(arr, offset);
        if (!(0, validate_js_1.default)(uuid)) {
          throw TypeError("Stringified UUID is invalid");
        }
        return uuid;
      }
      exports.default = stringify;
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/rng.js
  var require_rng = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/rng.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var getRandomValues;
      var rnds8 = new Uint8Array(16);
      function rng() {
        if (!getRandomValues) {
          if (typeof crypto === "undefined" || !crypto.getRandomValues) {
            throw new Error("crypto.getRandomValues() not supported. See https://github.com/uuidjs/uuid#getrandomvalues-not-supported");
          }
          getRandomValues = crypto.getRandomValues.bind(crypto);
        }
        return getRandomValues(rnds8);
      }
      exports.default = rng;
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/v1.js
  var require_v1 = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/v1.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.updateV1State = void 0;
      var rng_js_1 = require_rng();
      var stringify_js_1 = require_stringify();
      var _state = {};
      function v1(options, buf, offset) {
        var _a, _b, _c, _d;
        let bytes;
        const isV6 = (_a = options == null ? void 0 : options._v6) != null ? _a : false;
        if (options) {
          const optionsKeys = Object.keys(options);
          if (optionsKeys.length === 1 && optionsKeys[0] === "_v6") {
            options = void 0;
          }
        }
        if (options) {
          bytes = v1Bytes((_d = (_c = options.random) != null ? _c : (_b = options.rng) == null ? void 0 : _b.call(options)) != null ? _d : (0, rng_js_1.default)(), options.msecs, options.nsecs, options.clockseq, options.node, buf, offset);
        } else {
          const now = Date.now();
          const rnds = (0, rng_js_1.default)();
          updateV1State(_state, now, rnds);
          bytes = v1Bytes(rnds, _state.msecs, _state.nsecs, isV6 ? void 0 : _state.clockseq, isV6 ? void 0 : _state.node, buf, offset);
        }
        return buf != null ? buf : (0, stringify_js_1.unsafeStringify)(bytes);
      }
      function updateV1State(state, now, rnds) {
        var _a, _b;
        (_a = state.msecs) != null ? _a : state.msecs = -Infinity;
        (_b = state.nsecs) != null ? _b : state.nsecs = 0;
        if (now === state.msecs) {
          state.nsecs++;
          if (state.nsecs >= 1e4) {
            state.node = void 0;
            state.nsecs = 0;
          }
        } else if (now > state.msecs) {
          state.nsecs = 0;
        } else if (now < state.msecs) {
          state.node = void 0;
        }
        if (!state.node) {
          state.node = rnds.slice(10, 16);
          state.node[0] |= 1;
          state.clockseq = (rnds[8] << 8 | rnds[9]) & 16383;
        }
        state.msecs = now;
        return state;
      }
      exports.updateV1State = updateV1State;
      function v1Bytes(rnds, msecs, nsecs, clockseq, node, buf, offset = 0) {
        if (rnds.length < 16) {
          throw new Error("Random bytes length must be >= 16");
        }
        if (!buf) {
          buf = new Uint8Array(16);
          offset = 0;
        } else {
          if (offset < 0 || offset + 16 > buf.length) {
            throw new RangeError(`UUID byte range ${offset}:${offset + 15} is out of buffer bounds`);
          }
        }
        msecs != null ? msecs : msecs = Date.now();
        nsecs != null ? nsecs : nsecs = 0;
        clockseq != null ? clockseq : clockseq = (rnds[8] << 8 | rnds[9]) & 16383;
        node != null ? node : node = rnds.slice(10, 16);
        msecs += 122192928e5;
        const tl = ((msecs & 268435455) * 1e4 + nsecs) % 4294967296;
        buf[offset++] = tl >>> 24 & 255;
        buf[offset++] = tl >>> 16 & 255;
        buf[offset++] = tl >>> 8 & 255;
        buf[offset++] = tl & 255;
        const tmh = msecs / 4294967296 * 1e4 & 268435455;
        buf[offset++] = tmh >>> 8 & 255;
        buf[offset++] = tmh & 255;
        buf[offset++] = tmh >>> 24 & 15 | 16;
        buf[offset++] = tmh >>> 16 & 255;
        buf[offset++] = clockseq >>> 8 | 128;
        buf[offset++] = clockseq & 255;
        for (let n = 0; n < 6; ++n) {
          buf[offset++] = node[n];
        }
        return buf;
      }
      exports.default = v1;
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/v1ToV6.js
  var require_v1ToV6 = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/v1ToV6.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var parse_js_1 = require_parse();
      var stringify_js_1 = require_stringify();
      function v1ToV6(uuid) {
        const v1Bytes = typeof uuid === "string" ? (0, parse_js_1.default)(uuid) : uuid;
        const v6Bytes = _v1ToV6(v1Bytes);
        return typeof uuid === "string" ? (0, stringify_js_1.unsafeStringify)(v6Bytes) : v6Bytes;
      }
      exports.default = v1ToV6;
      function _v1ToV6(v1Bytes) {
        return Uint8Array.of((v1Bytes[6] & 15) << 4 | v1Bytes[7] >> 4 & 15, (v1Bytes[7] & 15) << 4 | (v1Bytes[4] & 240) >> 4, (v1Bytes[4] & 15) << 4 | (v1Bytes[5] & 240) >> 4, (v1Bytes[5] & 15) << 4 | (v1Bytes[0] & 240) >> 4, (v1Bytes[0] & 15) << 4 | (v1Bytes[1] & 240) >> 4, (v1Bytes[1] & 15) << 4 | (v1Bytes[2] & 240) >> 4, 96 | v1Bytes[2] & 15, v1Bytes[3], v1Bytes[8], v1Bytes[9], v1Bytes[10], v1Bytes[11], v1Bytes[12], v1Bytes[13], v1Bytes[14], v1Bytes[15]);
      }
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/md5.js
  var require_md5 = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/md5.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      function md5(bytes) {
        const words = uint8ToUint32(bytes);
        const md5Bytes = wordsToMd5(words, bytes.length * 8);
        return uint32ToUint8(md5Bytes);
      }
      function uint32ToUint8(input) {
        const bytes = new Uint8Array(input.length * 4);
        for (let i = 0; i < input.length * 4; i++) {
          bytes[i] = input[i >> 2] >>> i % 4 * 8 & 255;
        }
        return bytes;
      }
      function getOutputLength(inputLength8) {
        return (inputLength8 + 64 >>> 9 << 4) + 14 + 1;
      }
      function wordsToMd5(x, len) {
        const xpad = new Uint32Array(getOutputLength(len)).fill(0);
        xpad.set(x);
        xpad[len >> 5] |= 128 << len % 32;
        xpad[xpad.length - 1] = len;
        x = xpad;
        let a = 1732584193;
        let b = -271733879;
        let c = -1732584194;
        let d = 271733878;
        for (let i = 0; i < x.length; i += 16) {
          const olda = a;
          const oldb = b;
          const oldc = c;
          const oldd = d;
          a = md5ff(a, b, c, d, x[i], 7, -680876936);
          d = md5ff(d, a, b, c, x[i + 1], 12, -389564586);
          c = md5ff(c, d, a, b, x[i + 2], 17, 606105819);
          b = md5ff(b, c, d, a, x[i + 3], 22, -1044525330);
          a = md5ff(a, b, c, d, x[i + 4], 7, -176418897);
          d = md5ff(d, a, b, c, x[i + 5], 12, 1200080426);
          c = md5ff(c, d, a, b, x[i + 6], 17, -1473231341);
          b = md5ff(b, c, d, a, x[i + 7], 22, -45705983);
          a = md5ff(a, b, c, d, x[i + 8], 7, 1770035416);
          d = md5ff(d, a, b, c, x[i + 9], 12, -1958414417);
          c = md5ff(c, d, a, b, x[i + 10], 17, -42063);
          b = md5ff(b, c, d, a, x[i + 11], 22, -1990404162);
          a = md5ff(a, b, c, d, x[i + 12], 7, 1804603682);
          d = md5ff(d, a, b, c, x[i + 13], 12, -40341101);
          c = md5ff(c, d, a, b, x[i + 14], 17, -1502002290);
          b = md5ff(b, c, d, a, x[i + 15], 22, 1236535329);
          a = md5gg(a, b, c, d, x[i + 1], 5, -165796510);
          d = md5gg(d, a, b, c, x[i + 6], 9, -1069501632);
          c = md5gg(c, d, a, b, x[i + 11], 14, 643717713);
          b = md5gg(b, c, d, a, x[i], 20, -373897302);
          a = md5gg(a, b, c, d, x[i + 5], 5, -701558691);
          d = md5gg(d, a, b, c, x[i + 10], 9, 38016083);
          c = md5gg(c, d, a, b, x[i + 15], 14, -660478335);
          b = md5gg(b, c, d, a, x[i + 4], 20, -405537848);
          a = md5gg(a, b, c, d, x[i + 9], 5, 568446438);
          d = md5gg(d, a, b, c, x[i + 14], 9, -1019803690);
          c = md5gg(c, d, a, b, x[i + 3], 14, -187363961);
          b = md5gg(b, c, d, a, x[i + 8], 20, 1163531501);
          a = md5gg(a, b, c, d, x[i + 13], 5, -1444681467);
          d = md5gg(d, a, b, c, x[i + 2], 9, -51403784);
          c = md5gg(c, d, a, b, x[i + 7], 14, 1735328473);
          b = md5gg(b, c, d, a, x[i + 12], 20, -1926607734);
          a = md5hh(a, b, c, d, x[i + 5], 4, -378558);
          d = md5hh(d, a, b, c, x[i + 8], 11, -2022574463);
          c = md5hh(c, d, a, b, x[i + 11], 16, 1839030562);
          b = md5hh(b, c, d, a, x[i + 14], 23, -35309556);
          a = md5hh(a, b, c, d, x[i + 1], 4, -1530992060);
          d = md5hh(d, a, b, c, x[i + 4], 11, 1272893353);
          c = md5hh(c, d, a, b, x[i + 7], 16, -155497632);
          b = md5hh(b, c, d, a, x[i + 10], 23, -1094730640);
          a = md5hh(a, b, c, d, x[i + 13], 4, 681279174);
          d = md5hh(d, a, b, c, x[i], 11, -358537222);
          c = md5hh(c, d, a, b, x[i + 3], 16, -722521979);
          b = md5hh(b, c, d, a, x[i + 6], 23, 76029189);
          a = md5hh(a, b, c, d, x[i + 9], 4, -640364487);
          d = md5hh(d, a, b, c, x[i + 12], 11, -421815835);
          c = md5hh(c, d, a, b, x[i + 15], 16, 530742520);
          b = md5hh(b, c, d, a, x[i + 2], 23, -995338651);
          a = md5ii(a, b, c, d, x[i], 6, -198630844);
          d = md5ii(d, a, b, c, x[i + 7], 10, 1126891415);
          c = md5ii(c, d, a, b, x[i + 14], 15, -1416354905);
          b = md5ii(b, c, d, a, x[i + 5], 21, -57434055);
          a = md5ii(a, b, c, d, x[i + 12], 6, 1700485571);
          d = md5ii(d, a, b, c, x[i + 3], 10, -1894986606);
          c = md5ii(c, d, a, b, x[i + 10], 15, -1051523);
          b = md5ii(b, c, d, a, x[i + 1], 21, -2054922799);
          a = md5ii(a, b, c, d, x[i + 8], 6, 1873313359);
          d = md5ii(d, a, b, c, x[i + 15], 10, -30611744);
          c = md5ii(c, d, a, b, x[i + 6], 15, -1560198380);
          b = md5ii(b, c, d, a, x[i + 13], 21, 1309151649);
          a = md5ii(a, b, c, d, x[i + 4], 6, -145523070);
          d = md5ii(d, a, b, c, x[i + 11], 10, -1120210379);
          c = md5ii(c, d, a, b, x[i + 2], 15, 718787259);
          b = md5ii(b, c, d, a, x[i + 9], 21, -343485551);
          a = safeAdd(a, olda);
          b = safeAdd(b, oldb);
          c = safeAdd(c, oldc);
          d = safeAdd(d, oldd);
        }
        return Uint32Array.of(a, b, c, d);
      }
      function uint8ToUint32(input) {
        if (input.length === 0) {
          return new Uint32Array();
        }
        const output = new Uint32Array(getOutputLength(input.length * 8)).fill(0);
        for (let i = 0; i < input.length; i++) {
          output[i >> 2] |= (input[i] & 255) << i % 4 * 8;
        }
        return output;
      }
      function safeAdd(x, y) {
        const lsw = (x & 65535) + (y & 65535);
        const msw = (x >> 16) + (y >> 16) + (lsw >> 16);
        return msw << 16 | lsw & 65535;
      }
      function bitRotateLeft(num, cnt) {
        return num << cnt | num >>> 32 - cnt;
      }
      function md5cmn(q, a, b, x, s, t) {
        return safeAdd(bitRotateLeft(safeAdd(safeAdd(a, q), safeAdd(x, t)), s), b);
      }
      function md5ff(a, b, c, d, x, s, t) {
        return md5cmn(b & c | ~b & d, a, b, x, s, t);
      }
      function md5gg(a, b, c, d, x, s, t) {
        return md5cmn(b & d | c & ~d, a, b, x, s, t);
      }
      function md5hh(a, b, c, d, x, s, t) {
        return md5cmn(b ^ c ^ d, a, b, x, s, t);
      }
      function md5ii(a, b, c, d, x, s, t) {
        return md5cmn(c ^ (b | ~d), a, b, x, s, t);
      }
      exports.default = md5;
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/v35.js
  var require_v35 = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/v35.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.URL = exports.DNS = exports.stringToBytes = void 0;
      var parse_js_1 = require_parse();
      var stringify_js_1 = require_stringify();
      function stringToBytes(str) {
        str = unescape(encodeURIComponent(str));
        const bytes = new Uint8Array(str.length);
        for (let i = 0; i < str.length; ++i) {
          bytes[i] = str.charCodeAt(i);
        }
        return bytes;
      }
      exports.stringToBytes = stringToBytes;
      exports.DNS = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";
      exports.URL = "6ba7b811-9dad-11d1-80b4-00c04fd430c8";
      function v35(version, hash, value, namespace, buf, offset) {
        const valueBytes = typeof value === "string" ? stringToBytes(value) : value;
        const namespaceBytes = typeof namespace === "string" ? (0, parse_js_1.default)(namespace) : namespace;
        if (typeof namespace === "string") {
          namespace = (0, parse_js_1.default)(namespace);
        }
        if ((namespace == null ? void 0 : namespace.length) !== 16) {
          throw TypeError("Namespace must be array-like (16 iterable integer values, 0-255)");
        }
        let bytes = new Uint8Array(16 + valueBytes.length);
        bytes.set(namespaceBytes);
        bytes.set(valueBytes, namespaceBytes.length);
        bytes = hash(bytes);
        bytes[6] = bytes[6] & 15 | version;
        bytes[8] = bytes[8] & 63 | 128;
        if (buf) {
          offset = offset || 0;
          if (offset < 0 || offset + 16 > buf.length) {
            throw new RangeError(`UUID byte range ${offset}:${offset + 15} is out of buffer bounds`);
          }
          for (let i = 0; i < 16; ++i) {
            buf[offset + i] = bytes[i];
          }
          return buf;
        }
        return (0, stringify_js_1.unsafeStringify)(bytes);
      }
      exports.default = v35;
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/v3.js
  var require_v3 = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/v3.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.URL = exports.DNS = void 0;
      var md5_js_1 = require_md5();
      var v35_js_1 = require_v35();
      var v35_js_2 = require_v35();
      Object.defineProperty(exports, "DNS", { enumerable: true, get: function() {
        return v35_js_2.DNS;
      } });
      Object.defineProperty(exports, "URL", { enumerable: true, get: function() {
        return v35_js_2.URL;
      } });
      function v3(value, namespace, buf, offset) {
        return (0, v35_js_1.default)(48, md5_js_1.default, value, namespace, buf, offset);
      }
      v3.DNS = v35_js_1.DNS;
      v3.URL = v35_js_1.URL;
      exports.default = v3;
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/native.js
  var require_native = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/native.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var randomUUID = typeof crypto !== "undefined" && crypto.randomUUID && crypto.randomUUID.bind(crypto);
      exports.default = { randomUUID };
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/v4.js
  var require_v4 = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/v4.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var native_js_1 = require_native();
      var rng_js_1 = require_rng();
      var stringify_js_1 = require_stringify();
      function v4(options, buf, offset) {
        var _a, _b, _c;
        if (native_js_1.default.randomUUID && !buf && !options) {
          return native_js_1.default.randomUUID();
        }
        options = options || {};
        const rnds = (_c = (_b = options.random) != null ? _b : (_a = options.rng) == null ? void 0 : _a.call(options)) != null ? _c : (0, rng_js_1.default)();
        if (rnds.length < 16) {
          throw new Error("Random bytes length must be >= 16");
        }
        rnds[6] = rnds[6] & 15 | 64;
        rnds[8] = rnds[8] & 63 | 128;
        if (buf) {
          offset = offset || 0;
          if (offset < 0 || offset + 16 > buf.length) {
            throw new RangeError(`UUID byte range ${offset}:${offset + 15} is out of buffer bounds`);
          }
          for (let i = 0; i < 16; ++i) {
            buf[offset + i] = rnds[i];
          }
          return buf;
        }
        return (0, stringify_js_1.unsafeStringify)(rnds);
      }
      exports.default = v4;
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/sha1.js
  var require_sha1 = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/sha1.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      function f(s, x, y, z) {
        switch (s) {
          case 0:
            return x & y ^ ~x & z;
          case 1:
            return x ^ y ^ z;
          case 2:
            return x & y ^ x & z ^ y & z;
          case 3:
            return x ^ y ^ z;
        }
      }
      function ROTL(x, n) {
        return x << n | x >>> 32 - n;
      }
      function sha1(bytes) {
        const K = [1518500249, 1859775393, 2400959708, 3395469782];
        const H = [1732584193, 4023233417, 2562383102, 271733878, 3285377520];
        const newBytes = new Uint8Array(bytes.length + 1);
        newBytes.set(bytes);
        newBytes[bytes.length] = 128;
        bytes = newBytes;
        const l = bytes.length / 4 + 2;
        const N = Math.ceil(l / 16);
        const M = new Array(N);
        for (let i = 0; i < N; ++i) {
          const arr = new Uint32Array(16);
          for (let j = 0; j < 16; ++j) {
            arr[j] = bytes[i * 64 + j * 4] << 24 | bytes[i * 64 + j * 4 + 1] << 16 | bytes[i * 64 + j * 4 + 2] << 8 | bytes[i * 64 + j * 4 + 3];
          }
          M[i] = arr;
        }
        M[N - 1][14] = (bytes.length - 1) * 8 / Math.pow(2, 32);
        M[N - 1][14] = Math.floor(M[N - 1][14]);
        M[N - 1][15] = (bytes.length - 1) * 8 & 4294967295;
        for (let i = 0; i < N; ++i) {
          const W = new Uint32Array(80);
          for (let t = 0; t < 16; ++t) {
            W[t] = M[i][t];
          }
          for (let t = 16; t < 80; ++t) {
            W[t] = ROTL(W[t - 3] ^ W[t - 8] ^ W[t - 14] ^ W[t - 16], 1);
          }
          let a = H[0];
          let b = H[1];
          let c = H[2];
          let d = H[3];
          let e = H[4];
          for (let t = 0; t < 80; ++t) {
            const s = Math.floor(t / 20);
            const T = ROTL(a, 5) + f(s, b, c, d) + e + K[s] + W[t] >>> 0;
            e = d;
            d = c;
            c = ROTL(b, 30) >>> 0;
            b = a;
            a = T;
          }
          H[0] = H[0] + a >>> 0;
          H[1] = H[1] + b >>> 0;
          H[2] = H[2] + c >>> 0;
          H[3] = H[3] + d >>> 0;
          H[4] = H[4] + e >>> 0;
        }
        return Uint8Array.of(H[0] >> 24, H[0] >> 16, H[0] >> 8, H[0], H[1] >> 24, H[1] >> 16, H[1] >> 8, H[1], H[2] >> 24, H[2] >> 16, H[2] >> 8, H[2], H[3] >> 24, H[3] >> 16, H[3] >> 8, H[3], H[4] >> 24, H[4] >> 16, H[4] >> 8, H[4]);
      }
      exports.default = sha1;
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/v5.js
  var require_v5 = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/v5.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.URL = exports.DNS = void 0;
      var sha1_js_1 = require_sha1();
      var v35_js_1 = require_v35();
      var v35_js_2 = require_v35();
      Object.defineProperty(exports, "DNS", { enumerable: true, get: function() {
        return v35_js_2.DNS;
      } });
      Object.defineProperty(exports, "URL", { enumerable: true, get: function() {
        return v35_js_2.URL;
      } });
      function v5(value, namespace, buf, offset) {
        return (0, v35_js_1.default)(80, sha1_js_1.default, value, namespace, buf, offset);
      }
      v5.DNS = v35_js_1.DNS;
      v5.URL = v35_js_1.URL;
      exports.default = v5;
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/v6.js
  var require_v6 = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/v6.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var stringify_js_1 = require_stringify();
      var v1_js_1 = require_v1();
      var v1ToV6_js_1 = require_v1ToV6();
      function v6(options, buf, offset) {
        options != null ? options : options = {};
        offset != null ? offset : offset = 0;
        let bytes = (0, v1_js_1.default)(__spreadProps(__spreadValues({}, options), { _v6: true }), new Uint8Array(16));
        bytes = (0, v1ToV6_js_1.default)(bytes);
        if (buf) {
          if (offset < 0 || offset + 16 > buf.length) {
            throw new RangeError(`UUID byte range ${offset}:${offset + 15} is out of buffer bounds`);
          }
          for (let i = 0; i < 16; i++) {
            buf[offset + i] = bytes[i];
          }
          return buf;
        }
        return (0, stringify_js_1.unsafeStringify)(bytes);
      }
      exports.default = v6;
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/v6ToV1.js
  var require_v6ToV1 = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/v6ToV1.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var parse_js_1 = require_parse();
      var stringify_js_1 = require_stringify();
      function v6ToV1(uuid) {
        const v6Bytes = typeof uuid === "string" ? (0, parse_js_1.default)(uuid) : uuid;
        const v1Bytes = _v6ToV1(v6Bytes);
        return typeof uuid === "string" ? (0, stringify_js_1.unsafeStringify)(v1Bytes) : v1Bytes;
      }
      exports.default = v6ToV1;
      function _v6ToV1(v6Bytes) {
        return Uint8Array.of((v6Bytes[3] & 15) << 4 | v6Bytes[4] >> 4 & 15, (v6Bytes[4] & 15) << 4 | (v6Bytes[5] & 240) >> 4, (v6Bytes[5] & 15) << 4 | v6Bytes[6] & 15, v6Bytes[7], (v6Bytes[1] & 15) << 4 | (v6Bytes[2] & 240) >> 4, (v6Bytes[2] & 15) << 4 | (v6Bytes[3] & 240) >> 4, 16 | (v6Bytes[0] & 240) >> 4, (v6Bytes[0] & 15) << 4 | (v6Bytes[1] & 240) >> 4, v6Bytes[8], v6Bytes[9], v6Bytes[10], v6Bytes[11], v6Bytes[12], v6Bytes[13], v6Bytes[14], v6Bytes[15]);
      }
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/v7.js
  var require_v7 = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/v7.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.updateV7State = void 0;
      var rng_js_1 = require_rng();
      var stringify_js_1 = require_stringify();
      var _state = {};
      function v7(options, buf, offset) {
        var _a, _b, _c;
        let bytes;
        if (options) {
          bytes = v7Bytes((_c = (_b = options.random) != null ? _b : (_a = options.rng) == null ? void 0 : _a.call(options)) != null ? _c : (0, rng_js_1.default)(), options.msecs, options.seq, buf, offset);
        } else {
          const now = Date.now();
          const rnds = (0, rng_js_1.default)();
          updateV7State(_state, now, rnds);
          bytes = v7Bytes(rnds, _state.msecs, _state.seq, buf, offset);
        }
        return buf != null ? buf : (0, stringify_js_1.unsafeStringify)(bytes);
      }
      function updateV7State(state, now, rnds) {
        var _a, _b;
        (_a = state.msecs) != null ? _a : state.msecs = -Infinity;
        (_b = state.seq) != null ? _b : state.seq = 0;
        if (now > state.msecs) {
          state.seq = rnds[6] << 23 | rnds[7] << 16 | rnds[8] << 8 | rnds[9];
          state.msecs = now;
        } else {
          state.seq = state.seq + 1 | 0;
          if (state.seq === 0) {
            state.msecs++;
          }
        }
        return state;
      }
      exports.updateV7State = updateV7State;
      function v7Bytes(rnds, msecs, seq, buf, offset = 0) {
        if (rnds.length < 16) {
          throw new Error("Random bytes length must be >= 16");
        }
        if (!buf) {
          buf = new Uint8Array(16);
          offset = 0;
        } else {
          if (offset < 0 || offset + 16 > buf.length) {
            throw new RangeError(`UUID byte range ${offset}:${offset + 15} is out of buffer bounds`);
          }
        }
        msecs != null ? msecs : msecs = Date.now();
        seq != null ? seq : seq = rnds[6] * 127 << 24 | rnds[7] << 16 | rnds[8] << 8 | rnds[9];
        buf[offset++] = msecs / 1099511627776 & 255;
        buf[offset++] = msecs / 4294967296 & 255;
        buf[offset++] = msecs / 16777216 & 255;
        buf[offset++] = msecs / 65536 & 255;
        buf[offset++] = msecs / 256 & 255;
        buf[offset++] = msecs & 255;
        buf[offset++] = 112 | seq >>> 28 & 15;
        buf[offset++] = seq >>> 20 & 255;
        buf[offset++] = 128 | seq >>> 14 & 63;
        buf[offset++] = seq >>> 6 & 255;
        buf[offset++] = seq << 2 & 255 | rnds[10] & 3;
        buf[offset++] = rnds[11];
        buf[offset++] = rnds[12];
        buf[offset++] = rnds[13];
        buf[offset++] = rnds[14];
        buf[offset++] = rnds[15];
        return buf;
      }
      exports.default = v7;
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/version.js
  var require_version = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/version.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var validate_js_1 = require_validate();
      function version(uuid) {
        if (!(0, validate_js_1.default)(uuid)) {
          throw TypeError("Invalid UUID");
        }
        return parseInt(uuid.slice(14, 15), 16);
      }
      exports.default = version;
    }
  });

  // ../../node_modules/uuid/dist/cjs-browser/index.js
  var require_cjs_browser = __commonJS({
    "../../node_modules/uuid/dist/cjs-browser/index.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.version = exports.validate = exports.v7 = exports.v6ToV1 = exports.v6 = exports.v5 = exports.v4 = exports.v3 = exports.v1ToV6 = exports.v1 = exports.stringify = exports.parse = exports.NIL = exports.MAX = void 0;
      var max_js_1 = require_max();
      Object.defineProperty(exports, "MAX", { enumerable: true, get: function() {
        return max_js_1.default;
      } });
      var nil_js_1 = require_nil();
      Object.defineProperty(exports, "NIL", { enumerable: true, get: function() {
        return nil_js_1.default;
      } });
      var parse_js_1 = require_parse();
      Object.defineProperty(exports, "parse", { enumerable: true, get: function() {
        return parse_js_1.default;
      } });
      var stringify_js_1 = require_stringify();
      Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
        return stringify_js_1.default;
      } });
      var v1_js_1 = require_v1();
      Object.defineProperty(exports, "v1", { enumerable: true, get: function() {
        return v1_js_1.default;
      } });
      var v1ToV6_js_1 = require_v1ToV6();
      Object.defineProperty(exports, "v1ToV6", { enumerable: true, get: function() {
        return v1ToV6_js_1.default;
      } });
      var v3_js_1 = require_v3();
      Object.defineProperty(exports, "v3", { enumerable: true, get: function() {
        return v3_js_1.default;
      } });
      var v4_js_1 = require_v4();
      Object.defineProperty(exports, "v4", { enumerable: true, get: function() {
        return v4_js_1.default;
      } });
      var v5_js_1 = require_v5();
      Object.defineProperty(exports, "v5", { enumerable: true, get: function() {
        return v5_js_1.default;
      } });
      var v6_js_1 = require_v6();
      Object.defineProperty(exports, "v6", { enumerable: true, get: function() {
        return v6_js_1.default;
      } });
      var v6ToV1_js_1 = require_v6ToV1();
      Object.defineProperty(exports, "v6ToV1", { enumerable: true, get: function() {
        return v6ToV1_js_1.default;
      } });
      var v7_js_1 = require_v7();
      Object.defineProperty(exports, "v7", { enumerable: true, get: function() {
        return v7_js_1.default;
      } });
      var validate_js_1 = require_validate();
      Object.defineProperty(exports, "validate", { enumerable: true, get: function() {
        return validate_js_1.default;
      } });
      var version_js_1 = require_version();
      Object.defineProperty(exports, "version", { enumerable: true, get: function() {
        return version_js_1.default;
      } });
    }
  });

  // ../../node_modules/@graphistry/falcor-socket-datasource/dist/FalcorPubSubDataSource.js
  var require_FalcorPubSubDataSource = __commonJS({
    "../../node_modules/@graphistry/falcor-socket-datasource/dist/FalcorPubSubDataSource.js"(exports) {
      "use strict";
      var _defineProperty = require_define_property2();
      var _defineProperty2 = _interopRequireDefault(_defineProperty);
      var _assign = require_assign2();
      var _assign2 = _interopRequireDefault(_assign);
      Object.defineProperty(exports, "__esModule", {
        value: true
      });
      exports.FalcorPubSubDataSource = void 0;
      var _extends = _assign2.default || function(target) {
        for (var i = 1; i < arguments.length; i++) {
          var source = arguments[i];
          for (var key in source) {
            if (Object.prototype.hasOwnProperty.call(source, key)) {
              target[key] = source[key];
            }
          }
        }
        return target;
      };
      var _createClass = function() {
        function defineProperties(target, props) {
          for (var i = 0; i < props.length; i++) {
            var descriptor = props[i];
            descriptor.enumerable = descriptor.enumerable || false;
            descriptor.configurable = true;
            if ("value" in descriptor)
              descriptor.writable = true;
            (0, _defineProperty2.default)(target, descriptor.key, descriptor);
          }
        }
        return function(Constructor, protoProps, staticProps) {
          if (protoProps)
            defineProperties(Constructor.prototype, protoProps);
          if (staticProps)
            defineProperties(Constructor, staticProps);
          return Constructor;
        };
      }();
      function _interopRequireDefault(obj) {
        return obj && obj.__esModule ? obj : { default: obj };
      }
      var _uuid = require_cjs_browser();
      function _classCallCheck(instance, Constructor) {
        if (!(instance instanceof Constructor)) {
          throw new TypeError("Cannot call a class as a function");
        }
      }
      var FalcorPubSubDataSource = exports.FalcorPubSubDataSource = function() {
        function FalcorPubSubDataSource2(emitter, model) {
          var event = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : "falcor-operation";
          var cancel = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : "cancel-falcor-operation";
          _classCallCheck(this, FalcorPubSubDataSource2);
          this.event = event;
          this.model = model;
          this.cancel = cancel;
          this.emitter = emitter;
        }
        _createClass(FalcorPubSubDataSource2, [{
          key: "call",
          value: function call(callPath, callArgs, suffixes, thisPaths) {
            if (!Array.isArray(callPath)) {
              callPath = [callPath];
            }
            if (!Array.isArray(callArgs)) {
              callArgs = [callArgs];
            }
            if (!Array.isArray(suffixes)) {
              suffixes = [suffixes];
            }
            if (!Array.isArray(thisPaths)) {
              thisPaths = [thisPaths];
            }
            return this.operation("call", { callPath, callArgs, suffixes, thisPaths });
          }
        }, {
          key: "get",
          value: function get(pathSets) {
            return this.operation("get", { pathSets });
          }
        }, {
          key: "set",
          value: function set(jsonGraphEnvelope) {
            return this.operation("set", { jsonGraphEnvelope });
          }
        }, {
          key: "operation",
          value: function operation(method, parameters) {
            return {
              subscribe: request.bind(this, method, parameters)
            };
          }
        }]);
        return FalcorPubSubDataSource2;
      }();
      function request(method, parameters, observer) {
        if (typeof observer === "function") {
          observer = { onNext: observer, onError: arguments.length <= 3 ? void 0 : arguments[3], onCompleted: arguments.length <= 4 ? void 0 : arguments[4] };
        }
        var event = this.event, cancel = this.cancel, model = this.model, emitter = this.emitter;
        if (emitter && emitter.readyState !== "closed" && emitter.readyState !== "closing") {
          var handleResponse = function handleResponse2(_ref, handshake) {
            var kind = _ref.kind, value = _ref.value, error = _ref.error;
            if (!disposed) {
              switch (kind) {
                case "N":
                  observer.onNext && observer.onNext(value);
                  break;
                case "E":
                  disposed = true;
                  try {
                    emitter.removeListener(responseToken);
                  } catch (e) {
                  }
                  emitter.removeListener(responseToken, handleResponse2);
                  if (value !== void 0 && observer.onNext) {
                    observer.onNext(value);
                  }
                  observer.onError && observer.onError(error);
                  break;
                case "C":
                  disposed = true;
                  try {
                    emitter.removeListener(responseToken);
                  } catch (e) {
                  }
                  emitter.removeListener(responseToken, handleResponse2);
                  if (value !== void 0 && observer.onNext) {
                    observer.onNext(value);
                  }
                  observer.onCompleted && observer.onCompleted();
                  break;
              }
            }
            typeof handshake === "function" && handshake();
          };
          var disposed = false;
          var id = (0, _uuid.v4)();
          var responseToken = event + "-" + id;
          var cancellationToken = cancel + "-" + id;
          emitter.on(responseToken, handleResponse);
          emitter.emit(event, _extends({ id, method }, parameters));
          return {
            unsubscribe: function unsubscribe() {
              this.dispose();
            },
            dispose: function dispose() {
              if (!disposed) {
                disposed = true;
                try {
                  emitter.removeListener(responseToken);
                } catch (e) {
                }
                emitter.removeListener(responseToken, handleResponse);
                emitter.emit(cancellationToken);
              }
            }
          };
        }
        if (model) {
          var thisPath = void 0, callPath = void 0, pathSets = void 0, jsonGraphEnvelope = void 0;
          if (method === "set") {
            jsonGraphEnvelope = parameters.jsonGraphEnvelope;
          } else if (method === "get" || method === "call") {
            jsonGraphEnvelope = {};
            pathSets = parameters.pathSets;
            if (method === "call") {
              callPath = parameters.callPath;
              thisPath = callPath.slice(0, -1);
              pathSets = parameters.thisPaths || [];
              pathSets = pathSets.map(function(path) {
                return thisPath.concat(path);
              });
            }
            model._getPathValuesAsJSONG(model._materialize().withoutDataSource().treatErrorsAsValues(), pathSets, jsonGraphEnvelope, false, false);
          }
          observer.onNext && observer.onNext(jsonGraphEnvelope);
        }
        observer.onCompleted && observer.onCompleted();
        return {
          dispose: function dispose() {
          },
          unsubscribe: function unsubscribe() {
          }
        };
      }
    }
  });

  // ../../node_modules/@graphistry/falcor-socket-datasource/dist/PostMessageEmitter.js
  var require_PostMessageEmitter = __commonJS({
    "../../node_modules/@graphistry/falcor-socket-datasource/dist/PostMessageEmitter.js"(exports) {
      "use strict";
      var _defineProperty = require_define_property2();
      var _defineProperty2 = _interopRequireDefault(_defineProperty);
      var _assign = require_assign2();
      var _assign2 = _interopRequireDefault(_assign);
      Object.defineProperty(exports, "__esModule", {
        value: true
      });
      var _extends = _assign2.default || function(target) {
        for (var i = 1; i < arguments.length; i++) {
          var source = arguments[i];
          for (var key in source) {
            if (Object.prototype.hasOwnProperty.call(source, key)) {
              target[key] = source[key];
            }
          }
        }
        return target;
      };
      var _createClass = function() {
        function defineProperties(target, props) {
          for (var i = 0; i < props.length; i++) {
            var descriptor = props[i];
            descriptor.enumerable = descriptor.enumerable || false;
            descriptor.configurable = true;
            if ("value" in descriptor)
              descriptor.writable = true;
            (0, _defineProperty2.default)(target, descriptor.key, descriptor);
          }
        }
        return function(Constructor, protoProps, staticProps) {
          if (protoProps)
            defineProperties(Constructor.prototype, protoProps);
          if (staticProps)
            defineProperties(Constructor, staticProps);
          return Constructor;
        };
      }();
      function _interopRequireDefault(obj) {
        return obj && obj.__esModule ? obj : { default: obj };
      }
      function _objectWithoutProperties(obj, keys) {
        var target = {};
        for (var i in obj) {
          if (keys.indexOf(i) >= 0)
            continue;
          if (!Object.prototype.hasOwnProperty.call(obj, i))
            continue;
          target[i] = obj[i];
        }
        return target;
      }
      function _classCallCheck(instance, Constructor) {
        if (!(instance instanceof Constructor)) {
          throw new TypeError("Cannot call a class as a function");
        }
      }
      var PostMessageEmitter = exports.PostMessageEmitter = function() {
        function PostMessageEmitter2(source, sink) {
          var targetOrigin = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : "*";
          var event = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : "falcor-operation";
          var cancel = arguments.length > 4 && arguments[4] !== void 0 ? arguments[4] : "cancel-falcor-operation";
          _classCallCheck(this, PostMessageEmitter2);
          this.sink = sink;
          this.event = event;
          this.cancel = cancel;
          this.source = source;
          this.listeners = {};
          this.targetOrigin = targetOrigin;
          this.onPostMessage = this.onPostMessage.bind(this);
          source.addEventListener("message", this.onPostMessage);
        }
        _createClass(PostMessageEmitter2, [{
          key: "onPostMessage",
          value: function onPostMessage() {
            var event = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
            var _event$data = event.data, data = _event$data === void 0 ? {} : _event$data;
            var targetOrigin = this.targetOrigin;
            var type = data.type, rest = _objectWithoutProperties(data, ["type"]);
            if (!type || targetOrigin !== "*" && targetOrigin !== event.origin) {
              return;
            }
            if (~type.indexOf(this.event) || ~type.indexOf(this.cancel)) {
              var listeners = this.listeners, handlers = listeners[type];
              handlers && handlers.slice(0).forEach(function(handler) {
                return handler && handler(rest);
              });
            }
          }
        }, {
          key: "on",
          value: function on(eventName, handler) {
            var listeners = this.listeners;
            var handlers = listeners[eventName] || (listeners[eventName] = []);
            var handlerIndex = handlers.indexOf(handler);
            if (handlerIndex === -1) {
              handlers.push(handler);
            }
          }
        }, {
          key: "off",
          value: function off() {
            return this.removeListener.apply(this, arguments);
          }
        }, {
          key: "removeListener",
          value: function removeListener(eventName, handler) {
            var listeners = this.listeners;
            var handlers = listeners[eventName];
            var handlerIndex = handlers && handlers.indexOf(handler) || -1;
            ~handlerIndex && handlers.splice(handlerIndex, 1);
            if (handlers && handlers.length === 0) {
              delete listeners[eventName];
            }
          }
        }, {
          key: "emit",
          value: function emit(eventName, data) {
            this.sink && this.sink.postMessage(_extends({
              type: eventName
            }, data), this.targetOrigin || "*");
          }
        }, {
          key: "dispose",
          value: function dispose() {
            var source = this.source;
            this.sink = null;
            this.target = null;
            this.source = null;
            this.listeners = null;
            source && source.removeEventListener("message", this.onPostMessage);
          }
        }]);
        return PostMessageEmitter2;
      }();
    }
  });

  // ../../node_modules/@graphistry/falcor-socket-datasource/dist/PostMessageDataSource.js
  var require_PostMessageDataSource = __commonJS({
    "../../node_modules/@graphistry/falcor-socket-datasource/dist/PostMessageDataSource.js"(exports) {
      "use strict";
      var _getPrototypeOf = require_get_prototype_of2();
      var _getPrototypeOf2 = _interopRequireDefault(_getPrototypeOf);
      var _setPrototypeOf = require_set_prototype_of2();
      var _setPrototypeOf2 = _interopRequireDefault(_setPrototypeOf);
      var _create = require_create2();
      var _create2 = _interopRequireDefault(_create);
      Object.defineProperty(exports, "__esModule", {
        value: true
      });
      exports.PostMessageDataSource = void 0;
      function _interopRequireDefault(obj) {
        return obj && obj.__esModule ? obj : { default: obj };
      }
      var _PostMessageEmitter = require_PostMessageEmitter();
      var _FalcorPubSubDataSource = require_FalcorPubSubDataSource();
      function _classCallCheck(instance, Constructor) {
        if (!(instance instanceof Constructor)) {
          throw new TypeError("Cannot call a class as a function");
        }
      }
      function _possibleConstructorReturn(self2, call) {
        if (!self2) {
          throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
        }
        return call && (typeof call === "object" || typeof call === "function") ? call : self2;
      }
      function _inherits(subClass, superClass) {
        if (typeof superClass !== "function" && superClass !== null) {
          throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
        }
        subClass.prototype = (0, _create2.default)(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
        if (superClass)
          _setPrototypeOf2.default ? (0, _setPrototypeOf2.default)(subClass, superClass) : subClass.__proto__ = superClass;
      }
      var PostMessageDataSource2 = exports.PostMessageDataSource = function(_FalcorPubSubDataSour) {
        _inherits(PostMessageDataSource3, _FalcorPubSubDataSour);
        function PostMessageDataSource3(source, target, model) {
          var targetOrigin = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : "*";
          var event = arguments.length > 4 && arguments[4] !== void 0 ? arguments[4] : "falcor-operation";
          var cancel = arguments.length > 5 && arguments[5] !== void 0 ? arguments[5] : "cancel-falcor-operation";
          _classCallCheck(this, PostMessageDataSource3);
          return _possibleConstructorReturn(this, (PostMessageDataSource3.__proto__ || (0, _getPrototypeOf2.default)(PostMessageDataSource3)).call(this, new _PostMessageEmitter.PostMessageEmitter(source, target, targetOrigin, event, cancel), model, event, cancel));
        }
        return PostMessageDataSource3;
      }(_FalcorPubSubDataSource.FalcorPubSubDataSource);
    }
  });

  // ../../node_modules/@graphistry/falcor-socket-datasource/dist/FalcorPubSubDataSink.js
  var require_FalcorPubSubDataSink = __commonJS({
    "../../node_modules/@graphistry/falcor-socket-datasource/dist/FalcorPubSubDataSink.js"(exports) {
      "use strict";
      var _from = require_from2();
      var _from2 = _interopRequireDefault(_from);
      Object.defineProperty(exports, "__esModule", {
        value: true
      });
      function _interopRequireDefault(obj) {
        return obj && obj.__esModule ? obj : { default: obj };
      }
      function _toConsumableArray(arr) {
        if (Array.isArray(arr)) {
          for (var i = 0, arr2 = Array(arr.length); i < arr.length; i++) {
            arr2[i] = arr[i];
          }
          return arr2;
        } else {
          return (0, _from2.default)(arr);
        }
      }
      function _classCallCheck(instance, Constructor) {
        if (!(instance instanceof Constructor)) {
          throw new TypeError("Cannot call a class as a function");
        }
      }
      var FalcorPubSubDataSink = exports.FalcorPubSubDataSink = function FalcorPubSubDataSink2(emitter, getDataSource) {
        var event = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : "falcor-operation";
        var cancel = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : "cancel-falcor-operation";
        _classCallCheck(this, FalcorPubSubDataSink2);
        this.event = event;
        this.cancel = cancel;
        this.emitter = emitter;
        this.getDataSource = getDataSource;
        this.response = response.bind(this);
      };
      function response(_ref) {
        var id = _ref.id, callPath = _ref.callPath, callArgs = _ref.callArgs, jsonGraphEnvelope = _ref.jsonGraphEnvelope, method = _ref.method, pathSets = _ref.pathSets, suffixes = _ref.suffixes, thisPaths = _ref.thisPaths;
        var emitter = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : this.emitter;
        var parameters = void 0;
        if (method === "call") {
          parameters = [callPath, callArgs, suffixes, thisPaths];
        } else if (method === "get") {
          parameters = [pathSets];
        } else if (method === "set") {
          parameters = [jsonGraphEnvelope];
        } else {
          throw new Error(method + " is not a valid method");
        }
        var event = this.event, cancel = this.cancel, getDataSource = this.getDataSource;
        var responseToken = event + "-" + id;
        var cancellationToken = cancel + "-" + id;
        var operation = {}, disposed = false, value = void 0;
        var DataSource = getDataSource(emitter);
        var streaming = DataSource._streaming || false;
        emitter.on(cancellationToken, dispose);
        operation = DataSource[method].apply(DataSource, _toConsumableArray(parameters)).subscribe(function(x) {
          value = x;
          if (!disposed && streaming) {
            emitter.emit(responseToken, { kind: "N", value });
          }
        }, function(error) {
          if (dispose()) {
            if (streaming || value === void 0) {
              emitter.emit(responseToken, { kind: "E", error });
            } else {
              emitter.emit(responseToken, { kind: "E", error, value });
            }
          }
        }, function() {
          if (dispose()) {
            if (streaming || value === void 0) {
              emitter.emit(responseToken, { kind: "C" });
            } else {
              emitter.emit(responseToken, { kind: "C", value });
            }
          }
        });
        function dispose() {
          if (disposed) {
            return false;
          }
          disposed = true;
          try {
            emitter.removeListener(cancellationToken);
          } catch (e) {
          }
          emitter.removeListener(cancellationToken, dispose);
          if (!operation) {
            return false;
          }
          if (typeof operation.dispose === "function") {
            operation.dispose();
          } else if (typeof operation.unsubscribe === "function") {
            operation.unsubscribe();
          } else if (typeof operation === "function") {
            operation();
          }
          operation = null;
          return true;
        }
      }
    }
  });

  // ../../node_modules/@graphistry/falcor-socket-datasource/dist/PostMessageDataSink.js
  var require_PostMessageDataSink = __commonJS({
    "../../node_modules/@graphistry/falcor-socket-datasource/dist/PostMessageDataSink.js"(exports) {
      "use strict";
      var _setPrototypeOf = require_set_prototype_of2();
      var _setPrototypeOf2 = _interopRequireDefault(_setPrototypeOf);
      var _create = require_create2();
      var _create2 = _interopRequireDefault(_create);
      var _defineProperty = require_define_property2();
      var _defineProperty2 = _interopRequireDefault(_defineProperty);
      var _getPrototypeOf = require_get_prototype_of2();
      var _getPrototypeOf2 = _interopRequireDefault(_getPrototypeOf);
      var _getOwnPropertyDescriptor = require_get_own_property_descriptor2();
      var _getOwnPropertyDescriptor2 = _interopRequireDefault(_getOwnPropertyDescriptor);
      Object.defineProperty(exports, "__esModule", {
        value: true
      });
      exports.PostMessageDataSink = void 0;
      var _get = function get(object, property, receiver) {
        if (object === null)
          object = Function.prototype;
        var desc = (0, _getOwnPropertyDescriptor2.default)(object, property);
        if (desc === void 0) {
          var parent = (0, _getPrototypeOf2.default)(object);
          if (parent === null) {
            return void 0;
          } else {
            return get(parent, property, receiver);
          }
        } else if ("value" in desc) {
          return desc.value;
        } else {
          var getter = desc.get;
          if (getter === void 0) {
            return void 0;
          }
          return getter.call(receiver);
        }
      };
      var _createClass = function() {
        function defineProperties(target, props) {
          for (var i = 0; i < props.length; i++) {
            var descriptor = props[i];
            descriptor.enumerable = descriptor.enumerable || false;
            descriptor.configurable = true;
            if ("value" in descriptor)
              descriptor.writable = true;
            (0, _defineProperty2.default)(target, descriptor.key, descriptor);
          }
        }
        return function(Constructor, protoProps, staticProps) {
          if (protoProps)
            defineProperties(Constructor.prototype, protoProps);
          if (staticProps)
            defineProperties(Constructor, staticProps);
          return Constructor;
        };
      }();
      function _interopRequireDefault(obj) {
        return obj && obj.__esModule ? obj : { default: obj };
      }
      var _PostMessageEmitter2 = require_PostMessageEmitter();
      var _FalcorPubSubDataSink2 = require_FalcorPubSubDataSink();
      function _classCallCheck(instance, Constructor) {
        if (!(instance instanceof Constructor)) {
          throw new TypeError("Cannot call a class as a function");
        }
      }
      function _possibleConstructorReturn(self2, call) {
        if (!self2) {
          throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
        }
        return call && (typeof call === "object" || typeof call === "function") ? call : self2;
      }
      function _inherits(subClass, superClass) {
        if (typeof superClass !== "function" && superClass !== null) {
          throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
        }
        subClass.prototype = (0, _create2.default)(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
        if (superClass)
          _setPrototypeOf2.default ? (0, _setPrototypeOf2.default)(subClass, superClass) : subClass.__proto__ = superClass;
      }
      var PostMessageDataSink = exports.PostMessageDataSink = function(_FalcorPubSubDataSink) {
        _inherits(PostMessageDataSink2, _FalcorPubSubDataSink);
        function PostMessageDataSink2(getDataSource) {
          var source = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : window;
          var targetOrigin = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : "*";
          var event = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : "falcor-operation";
          var cancel = arguments.length > 4 && arguments[4] !== void 0 ? arguments[4] : "cancel-falcor-operation";
          _classCallCheck(this, PostMessageDataSink2);
          var _this = _possibleConstructorReturn(this, (PostMessageDataSink2.__proto__ || (0, _getPrototypeOf2.default)(PostMessageDataSink2)).call(this, null, getDataSource, event, cancel));
          _this.source = source;
          _this.targetOrigin = targetOrigin;
          _this.onPostMessage = _this.onPostMessage.bind(_this);
          source.addEventListener("message", _this.onPostMessage);
          return _this;
        }
        _createClass(PostMessageDataSink2, [{
          key: "onPostMessage",
          value: function onPostMessage() {
            var event = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
            var _event$data = event.data, data = _event$data === void 0 ? {} : _event$data;
            var targetOrigin = this.targetOrigin;
            if (data.type !== this.event || targetOrigin !== "*" && targetOrigin !== event.origin) {
              return;
            }
            this.response(data, new AutoDisposeEmitter(this.source, event.source, this.targetOrigin, this.event, this.cancel));
          }
        }, {
          key: "dispose",
          value: function dispose() {
            this.unsubscribe();
          }
        }, {
          key: "unsubscribe",
          value: function unsubscribe() {
            var source = this.source;
            this.source = null;
            source && source.removeEventListener("message", this.onPostMessage);
          }
        }]);
        return PostMessageDataSink2;
      }(_FalcorPubSubDataSink2.FalcorPubSubDataSink);
      var AutoDisposeEmitter = function(_PostMessageEmitter) {
        _inherits(AutoDisposeEmitter2, _PostMessageEmitter);
        function AutoDisposeEmitter2() {
          _classCallCheck(this, AutoDisposeEmitter2);
          return _possibleConstructorReturn(this, (AutoDisposeEmitter2.__proto__ || (0, _getPrototypeOf2.default)(AutoDisposeEmitter2)).apply(this, arguments));
        }
        _createClass(AutoDisposeEmitter2, [{
          key: "emit",
          value: function emit(eventName, data) {
            var _ref = data || {}, kind = _ref.kind;
            var retVal = _get(AutoDisposeEmitter2.prototype.__proto__ || (0, _getPrototypeOf2.default)(AutoDisposeEmitter2.prototype), "emit", this).call(this, eventName, data);
            if (kind === "E" || kind === "C") {
              this.dispose();
            }
            return retVal;
          }
        }]);
        return AutoDisposeEmitter2;
      }(_PostMessageEmitter2.PostMessageEmitter);
    }
  });

  // ../../node_modules/@graphistry/falcor-socket-datasource/dist/index.js
  var require_dist = __commonJS({
    "../../node_modules/@graphistry/falcor-socket-datasource/dist/index.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", {
        value: true
      });
      var _FalcorPubSubDataSource = require_FalcorPubSubDataSource();
      Object.defineProperty(exports, "FalcorPubSubDataSource", {
        enumerable: true,
        get: function get() {
          return _FalcorPubSubDataSource.FalcorPubSubDataSource;
        }
      });
      var _PostMessageDataSource = require_PostMessageDataSource();
      Object.defineProperty(exports, "PostMessageDataSource", {
        enumerable: true,
        get: function get() {
          return _PostMessageDataSource.PostMessageDataSource;
        }
      });
      var _FalcorPubSubDataSink = require_FalcorPubSubDataSink();
      Object.defineProperty(exports, "FalcorPubSubDataSink", {
        enumerable: true,
        get: function get() {
          return _FalcorPubSubDataSink.FalcorPubSubDataSink;
        }
      });
      var _PostMessageDataSink = require_PostMessageDataSink();
      Object.defineProperty(exports, "PostMessageDataSink", {
        enumerable: true,
        get: function get() {
          return _PostMessageDataSink.PostMessageDataSink;
        }
      });
      var _PostMessageEmitter = require_PostMessageEmitter();
      Object.defineProperty(exports, "PostMessageEmitter", {
        enumerable: true,
        get: function get() {
          return _PostMessageEmitter.PostMessageEmitter;
        }
      });
    }
  });

  // ../../node_modules/@graphistry/falcor-json-graph/src/index.js
  var require_src2 = __commonJS({
    "../../node_modules/@graphistry/falcor-json-graph/src/index.js"(exports, module) {
      var fromPath = require_src().fromPath;
      function sentinel(type, value, props) {
        var obj = /* @__PURE__ */ Object.create(null);
        if (props != null) {
          for (var key in props) {
            obj[key] = props[key];
          }
        }
        obj["$type"] = type;
        obj["value"] = value;
        return obj;
      }
      var helpers = {
        ref: function ref(path, props) {
          return sentinel("ref", fromPath(path), props);
        },
        atom: function atom(value, props) {
          return sentinel("atom", value, props);
        },
        undefined: function(props) {
          return sentinel("atom", void 0, props);
        },
        error: function error(errorValue, props) {
          return sentinel("error", errorValue, props);
        },
        pathValue: function pathValue(path, value) {
          return { path: fromPath(path), value };
        },
        pathInvalidation: function pathInvalidation(path) {
          return { path: fromPath(path), invalidated: true };
        }
      };
      helpers.$ref = helpers.ref;
      helpers.$atom = helpers.atom;
      helpers.$error = helpers.error;
      helpers.empty = helpers.undefined;
      helpers.$empty = helpers.undefined;
      helpers.$value = helpers.pathValue;
      helpers.$pathValue = helpers.pathValue;
      helpers.$invalidate = helpers.pathInvalidation;
      helpers.$invalidation = helpers.pathInvalidation;
      module.exports = helpers;
    }
  });

  // src/index.js
  var src_exports = {};
  __export(src_exports, {
    Client: () => Client2,
    ClientPKey: () => ClientPKey2,
    Dataset: () => Dataset2,
    EdgeFile: () => EdgeFile2,
    File: () => File2,
    GraphistryJS: () => GraphistryJS,
    NodeFile: () => NodeFile2,
    Observable: () => Observable,
    ReplaySubject: () => ReplaySubject,
    Subject: () => Subject,
    addExclusion: () => addExclusion,
    addExclusions: () => addExclusions,
    addFilter: () => addFilter,
    addFilters: () => addFilters,
    ajax: () => ajax,
    autocenter: () => autocenter,
    catchError: () => catchError,
    concatMap: () => concatMap,
    delay: () => delay,
    encodeAxis: () => encodeAxis,
    encodeColor: () => encodeColor,
    encodeDefaultColor: () => encodeDefaultColor,
    encodeDefaultEdgeColor: () => encodeDefaultEdgeColor,
    encodeDefaultEdgeIcons: () => encodeDefaultEdgeIcons,
    encodeDefaultEdgeSize: () => encodeDefaultEdgeSize,
    encodeDefaultIcons: () => encodeDefaultIcons,
    encodeDefaultPointColor: () => encodeDefaultPointColor,
    encodeDefaultPointIcons: () => encodeDefaultPointIcons,
    encodeDefaultPointSize: () => encodeDefaultPointSize,
    encodeDefaultSize: () => encodeDefaultSize,
    encodeEdgeColor: () => encodeEdgeColor,
    encodeEdgeIcons: () => encodeEdgeIcons,
    encodeIcons: () => encodeIcons,
    encodePointColor: () => encodePointColor,
    encodePointIcons: () => encodePointIcons,
    encodePointSize: () => encodePointSize,
    encodeSize: () => encodeSize,
    filter: () => filter,
    first: () => first,
    forkJoin: () => forkJoin,
    fromEvent: () => fromEvent,
    getCurrentWorkbook: () => getCurrentWorkbook,
    graphistryJS: () => graphistryJS,
    isEmpty: () => isEmpty,
    labelUpdates: () => labelUpdates,
    last: () => last2,
    makeCaller: () => makeCaller,
    makeCallerJSON: () => makeCallerJSON,
    makeGetter: () => makeGetter,
    makeGetterJSON: () => makeGetterJSON,
    makeSetter: () => makeSetter,
    makeSetterWithModel: () => makeSetterWithModel,
    map: () => map,
    mergeAll: () => mergeAll,
    mergeMap: () => mergeMap,
    of: () => of,
    pipe: () => pipe,
    playUpdates: () => playUpdates,
    resetColor: () => resetColor,
    resetEdgeColor: () => resetEdgeColor,
    resetEdgeIcons: () => resetEdgeIcons,
    resetExclusions: () => resetExclusions,
    resetFilters: () => resetFilters,
    resetIcons: () => resetIcons,
    resetPointColor: () => resetPointColor,
    resetPointIcons: () => resetPointIcons,
    resetPointSize: () => resetPointSize,
    resetSize: () => resetSize,
    saveWorkbook: () => saveWorkbook,
    scan: () => scan,
    selectionUpdates: () => selectionUpdates,
    setHighlightExternal: () => setHighlightExternal,
    setSelectionExternal: () => setSelectionExternal,
    share: () => share,
    shareReplay: () => shareReplay,
    startWith: () => startWith,
    subscribeLabels: () => subscribeLabels,
    subscribeSelections: () => subscribeSelections,
    switchMap: () => switchMap,
    take: () => take,
    takeLast: () => takeLast,
    tap: () => tap,
    tickClustering: () => tickClustering,
    timer: () => timer,
    toggleClustering: () => toggleClustering,
    toggleHistograms: () => toggleHistograms,
    toggleInspector: () => toggleInspector,
    togglePanel: () => togglePanel,
    toggleTimebars: () => toggleTimebars,
    toggleToolbar: () => toggleToolbar,
    updateSetting: () => updateSetting,
    updateZoom: () => updateZoom
  });
  var import_shallowequal = __toESM(require_shallowequal());
  var import_falcor_model_rxjs = __toESM(require_Model());
  var import_falcor_socket_datasource = __toESM(require_dist());
  var import_falcor_json_graph = __toESM(require_src2());

  // ../js-upload-api/dist/errors.js
  var __extends = function() {
    var extendStatics2 = function(d, b) {
      extendStatics2 = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
        d2.__proto__ = b2;
      } || function(d2, b2) {
        for (var p in b2)
          if (Object.prototype.hasOwnProperty.call(b2, p))
            d2[p] = b2[p];
      };
      return extendStatics2(d, b);
    };
    return function(d, b) {
      if (typeof b !== "function" && b !== null)
        throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
      extendStatics2(d, b);
      function __() {
        this.constructor = d;
      }
      d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
  }();
  var __assign = function() {
    __assign = Object.assign || function(t) {
      for (var s, i = 1, n = arguments.length; i < n; i++) {
        s = arguments[i];
        for (var p in s)
          if (Object.prototype.hasOwnProperty.call(s, p))
            t[p] = s[p];
      }
      return t;
    };
    return __assign.apply(this, arguments);
  };
  var GraphistryApiError = function(_super) {
    __extends(GraphistryApiError2, _super);
    function GraphistryApiError2(message, options) {
      var _newTarget = this.constructor;
      var _this = _super.call(this, message) || this;
      Object.setPrototypeOf(_this, _newTarget.prototype);
      _this.name = "GraphistryApiError";
      _this.kind = options.kind;
      _this.url = options.url;
      _this.status = options.status;
      _this.response = options.response;
      _this.cause = options.cause;
      _this.timeoutMs = options.timeoutMs;
      return _this;
    }
    return GraphistryApiError2;
  }(Error);
  var GraphistryHttpError = function(_super) {
    __extends(GraphistryHttpError2, _super);
    function GraphistryHttpError2(message, options) {
      var _this = _super.call(this, message, __assign(__assign({}, options), { kind: "http" })) || this;
      _this.name = "GraphistryHttpError";
      return _this;
    }
    return GraphistryHttpError2;
  }(GraphistryApiError);
  var GraphistryNetworkError = function(_super) {
    __extends(GraphistryNetworkError2, _super);
    function GraphistryNetworkError2(url, cause) {
      var _this = _super.call(this, "Graphistry request failed before receiving a response (".concat(url, ")"), { kind: "network", url, cause }) || this;
      _this.name = "GraphistryNetworkError";
      return _this;
    }
    return GraphistryNetworkError2;
  }(GraphistryApiError);
  var GraphistryTimeoutError = function(_super) {
    __extends(GraphistryTimeoutError2, _super);
    function GraphistryTimeoutError2(url, timeoutMs) {
      var _this = _super.call(this, "Graphistry request timed out after ".concat(timeoutMs, " ms (").concat(url, ")"), { kind: "timeout", url, timeoutMs }) || this;
      _this.name = "GraphistryTimeoutError";
      return _this;
    }
    return GraphistryTimeoutError2;
  }(GraphistryApiError);
  var GraphistryAbortError = function(_super) {
    __extends(GraphistryAbortError2, _super);
    function GraphistryAbortError2(url, cause) {
      var _this = _super.call(this, "Graphistry request was aborted (".concat(url, ")"), { kind: "abort", url, cause }) || this;
      _this.name = "GraphistryAbortError";
      return _this;
    }
    return GraphistryAbortError2;
  }(GraphistryApiError);
  var GraphistryResponseError = function(_super) {
    __extends(GraphistryResponseError2, _super);
    function GraphistryResponseError2(url, status, cause) {
      var _this = _super.call(this, "Unexpected non-JSON response from ".concat(url, " (HTTP ").concat(status, ")"), { kind: "response", url, status, cause }) || this;
      _this.name = "GraphistryResponseError";
      return _this;
    }
    return GraphistryResponseError2;
  }(GraphistryApiError);
  var GraphistryAuthError = function(_super) {
    __extends(GraphistryAuthError2, _super);
    function GraphistryAuthError2(message, options) {
      var _this = _super.call(this, message, __assign(__assign({}, options), { kind: "auth" })) || this;
      _this.name = "GraphistryAuthError";
      return _this;
    }
    return GraphistryAuthError2;
  }(GraphistryApiError);

  // ../js-upload-api/dist/AbstractClient.js
  var __assign2 = function() {
    __assign2 = Object.assign || function(t) {
      for (var s, i = 1, n = arguments.length; i < n; i++) {
        s = arguments[i];
        for (var p in s)
          if (Object.prototype.hasOwnProperty.call(s, p))
            t[p] = s[p];
      }
      return t;
    };
    return __assign2.apply(this, arguments);
  };
  var __awaiter = function(thisArg, _arguments, P, generator) {
    function adopt(value) {
      return value instanceof P ? value : new P(function(resolve) {
        resolve(value);
      });
    }
    return new (P || (P = Promise))(function(resolve, reject) {
      function fulfilled(value) {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      }
      function rejected(value) {
        try {
          step(generator["throw"](value));
        } catch (e) {
          reject(e);
        }
      }
      function step(result) {
        result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected);
      }
      step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
  };
  var __generator = function(thisArg, body) {
    var _ = { label: 0, sent: function() {
      if (t[0] & 1)
        throw t[1];
      return t[1];
    }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() {
      return this;
    }), g;
    function verb(n) {
      return function(v) {
        return step([n, v]);
      };
    }
    function step(op) {
      if (f)
        throw new TypeError("Generator is already executing.");
      while (_)
        try {
          if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done)
            return t;
          if (y = 0, t)
            op = [op[0] & 2, t.value];
          switch (op[0]) {
            case 0:
            case 1:
              t = op;
              break;
            case 4:
              _.label++;
              return { value: op[1], done: false };
            case 5:
              _.label++;
              y = op[1];
              op = [0];
              continue;
            case 7:
              op = _.ops.pop();
              _.trys.pop();
              continue;
            default:
              if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
                _ = 0;
                continue;
              }
              if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
                _.label = op[1];
                break;
              }
              if (op[0] === 6 && _.label < t[1]) {
                _.label = t[1];
                t = op;
                break;
              }
              if (t && _.label < t[2]) {
                _.label = t[2];
                _.ops.push(op);
                break;
              }
              if (t[2])
                _.ops.pop();
              _.trys.pop();
              continue;
          }
          op = body.call(thisArg, _);
        } catch (e) {
          op = [6, e];
          y = 0;
        } finally {
          f = t = 0;
        }
      if (op[0] & 5)
        throw op[1];
      return { value: op[0] ? op[1] : void 0, done: true };
    }
  };
  var AbstractClient = function() {
    function AbstractClient2(org, protocol, host, clientProtocolHostname, fetchFn, version, agent, requestOptions) {
      if (protocol === void 0) {
        protocol = "https";
      }
      if (host === void 0) {
        host = "hub.graphistry.com";
      }
      if (fetchFn === void 0) {
        fetchFn = fetch;
      }
      if (agent === void 0) {
        agent = "@graphistry/js-upload-api";
      }
      if (requestOptions === void 0) {
        requestOptions = {};
      }
      this.org = org;
      this.protocol = protocol;
      this.host = host;
      this.fetch = fetchFn;
      this.version = version;
      this.agent = agent;
      this.requestOptions = requestOptions;
      this.clientProtocolHostname = clientProtocolHostname || "".concat(protocol, "://").concat(host);
    }
    AbstractClient2.prototype.setToken = function(token) {
      this._token = token;
      return this;
    };
    AbstractClient2.prototype.authTokenValid = function() {
      return Boolean(this._token);
    };
    AbstractClient2.prototype.validateToken = function(token, uri, status) {
      if (status === void 0) {
        status = 200;
      }
      if (typeof token !== "string" || token.length === 0) {
        throw new GraphistryAuthError("Auth token failure", { url: uri, status });
      }
      return token;
    };
    AbstractClient2.prototype.awaitWithCallerSignal = function(promise, url, options) {
      return __awaiter(this, void 0, void 0, function() {
        var signal;
        var _this = this;
        return __generator(this, function(_a) {
          switch (_a.label) {
            case 0:
              signal = options.signal;
              if (!signal)
                return [2, promise];
              this.validateRequestOptions(url, options);
              return [4, new Promise(function(resolve, reject) {
                var onAbort = function() {
                  return reject(new GraphistryAbortError(url, _this.abortReason(signal)));
                };
                var cleanup = function() {
                  return signal.removeEventListener("abort", onAbort);
                };
                signal.addEventListener("abort", onAbort, { once: true });
                promise.then(function(value) {
                  cleanup();
                  resolve(value);
                }, function(error) {
                  cleanup();
                  reject(error);
                });
              })];
            case 1:
              return [2, _a.sent()];
          }
        });
      });
    };
    AbstractClient2.prototype.post = function(uri, payload, baseHeaders, requestOptions) {
      if (baseHeaders === void 0) {
        baseHeaders = void 0;
      }
      return __awaiter(this, void 0, void 0, function() {
        var options, fullUrl, headers, sentAuthorization, response, refreshedHeaders;
        return __generator(this, function(_a) {
          switch (_a.label) {
            case 0:
              options = this.mergeRequestOptions(requestOptions);
              fullUrl = this.getBaseUrl() + uri;
              this.validateRequestOptions(fullUrl, options);
              return [4, this.awaitWithCallerSignal(this.getSecureHeaders(baseHeaders), fullUrl, options)];
            case 1:
              headers = _a.sent();
              sentAuthorization = headers.Authorization;
              return [4, this.postToApi(uri, payload, headers, void 0, options)];
            case 2:
              response = _a.sent();
              if (!(response.status === 401 && this.isServerConfigured()))
                return [3, 5];
              this.validateRequestOptions(fullUrl, options);
              if (sentAuthorization === "Bearer ".concat(this._token)) {
                this._token = void 0;
                this._getAuthTokenPromise = void 0;
                this.startLogin();
              }
              return [4, this.awaitWithCallerSignal(this.getSecureHeaders(baseHeaders), fullUrl, options)];
            case 3:
              refreshedHeaders = _a.sent();
              return [4, this.postToApi(uri, payload, refreshedHeaders, void 0, options)];
            case 4:
              response = _a.sent();
              _a.label = 5;
            case 5:
              return [4, this.readJson(response, uri)];
            case 6:
              return [2, _a.sent()];
          }
        });
      });
    };
    AbstractClient2.prototype.asAuthError = function(error) {
      if (error instanceof GraphistryHttpError) {
        return new GraphistryAuthError("Auth token failure", {
          url: error.url,
          status: error.status,
          response: error.response,
          cause: error
        });
      }
      return error;
    };
    AbstractClient2.prototype.startLogin = function() {
      var _this = this;
      var pending = this.getAuthToken();
      this._getAuthTokenPromise = pending;
      pending.catch(function() {
        if (_this._getAuthTokenPromise === pending) {
          _this._getAuthTokenPromise = void 0;
        }
      });
      return pending;
    };
    AbstractClient2.prototype.readJson = function(response, uri) {
      return __awaiter(this, void 0, void 0, function() {
        var body, error_1;
        return __generator(this, function(_a) {
          switch (_a.label) {
            case 0:
              _a.trys.push([0, 2, , 3]);
              return [4, response.json()];
            case 1:
              body = _a.sent();
              return [3, 3];
            case 2:
              error_1 = _a.sent();
              throw new GraphistryResponseError(uri, response && response.status, error_1);
            case 3:
              if (response && response.ok === false) {
                throw new GraphistryHttpError("Graphistry request failed with HTTP ".concat(response.status, " (").concat(uri, ")"), {
                  url: response.url || uri,
                  status: response.status,
                  response: body
                });
              }
              return [2, body];
          }
        });
      });
    };
    AbstractClient2.isConfigurationValid = function(userId, secret, host) {
      return (userId || "") !== "" && (secret || "") !== "" && (host || "") !== "";
    };
    AbstractClient2.prototype.getToApi = function(url, headers, baseUrl, requestOptions) {
      return __awaiter(this, void 0, void 0, function() {
        var response;
        return __generator(this, function(_a) {
          switch (_a.label) {
            case 0:
              return [4, this.executeFetch((baseUrl !== null && baseUrl !== void 0 ? baseUrl : this.getBaseUrl()) + url, {
                method: "GET",
                headers
              }, requestOptions)];
            case 1:
              response = _a.sent();
              return [2, response];
          }
        });
      });
    };
    AbstractClient2.prototype.postToApi = function(url, data, headers, baseUrl, requestOptions) {
      return __awaiter(this, void 0, void 0, function() {
        var response;
        return __generator(this, function(_a) {
          switch (_a.label) {
            case 0:
              return [4, this.executeFetch((baseUrl !== null && baseUrl !== void 0 ? baseUrl : this.getBaseUrl()) + url, {
                method: "POST",
                headers,
                body: data instanceof ArrayBuffer || ArrayBuffer.isView(data) ? data : JSON.stringify(data)
              }, requestOptions)];
            case 1:
              response = _a.sent();
              return [2, response];
          }
        });
      });
    };
    AbstractClient2.prototype.mergeRequestOptions = function(requestOptions) {
      return __assign2(__assign2({}, this.requestOptions), requestOptions);
    };
    AbstractClient2.prototype.abortReason = function(signal) {
      return signal === null || signal === void 0 ? void 0 : signal.reason;
    };
    AbstractClient2.prototype.validateRequestOptions = function(url, options) {
      if (options.timeoutMs !== void 0 && (!Number.isFinite(options.timeoutMs) || options.timeoutMs <= 0)) {
        throw new RangeError("timeoutMs must be a positive finite number");
      }
      if (options.signal && options.signal.aborted) {
        throw new GraphistryAbortError(url, this.abortReason(options.signal));
      }
    };
    AbstractClient2.prototype.executeFetch = function(url, init, requestOptions) {
      return __awaiter(this, void 0, void 0, function() {
        var options, controller, rejectAbort, timedOut, timeoutHandle, abortPromise, onAbort, fetchImpl_1, request, error_2, reason;
        var _this = this;
        return __generator(this, function(_a) {
          switch (_a.label) {
            case 0:
              options = this.mergeRequestOptions(requestOptions);
              this.validateRequestOptions(url, options);
              controller = new AbortController();
              timedOut = false;
              abortPromise = new Promise(function(_resolve, reject) {
                rejectAbort = reject;
              });
              onAbort = function() {
                var error = timedOut ? new GraphistryTimeoutError(url, typeof options.timeoutMs === "number" ? options.timeoutMs : 0) : new GraphistryAbortError(url, _this.abortReason(options.signal));
                rejectAbort(error);
                controller.abort();
              };
              if (options.signal) {
                options.signal.addEventListener("abort", onAbort, { once: true });
              }
              if (options.timeoutMs !== void 0) {
                timeoutHandle = setTimeout(function() {
                  timedOut = true;
                  onAbort();
                }, options.timeoutMs);
              }
              _a.label = 1;
            case 1:
              _a.trys.push([1, 3, 4, 5]);
              fetchImpl_1 = this.fetch;
              request = Promise.resolve().then(function() {
                return fetchImpl_1(url, __assign2(__assign2({}, init), { signal: controller.signal }));
              });
              return [4, Promise.race([request, abortPromise])];
            case 2:
              return [2, _a.sent()];
            case 3:
              error_2 = _a.sent();
              if (error_2 instanceof GraphistryApiError)
                throw error_2;
              if (timedOut && options.timeoutMs !== void 0)
                throw new GraphistryTimeoutError(url, options.timeoutMs);
              if (options.signal && options.signal.aborted) {
                reason = this.abortReason(options.signal);
                throw new GraphistryAbortError(url, reason !== void 0 ? reason : error_2);
              }
              throw new GraphistryNetworkError(url, error_2);
            case 4:
              if (timeoutHandle !== void 0)
                clearTimeout(timeoutHandle);
              if (options.signal)
                options.signal.removeEventListener("abort", onAbort);
              return [7];
            case 5:
              return [2];
          }
        });
      });
    };
    AbstractClient2.prototype.getBaseHeaders = function() {
      return {
        "Accept": "application/json",
        "Content-Type": "application/json"
      };
    };
    AbstractClient2.prototype.getBaseUrl = function() {
      return "".concat(this.protocol, "://").concat(this.host, "/");
    };
    AbstractClient2.prototype.getSecureHeaders = function(baseHeaders) {
      return __awaiter(this, void 0, void 0, function() {
        var headers, tok;
        return __generator(this, function(_a) {
          switch (_a.label) {
            case 0:
              headers = __assign2({}, baseHeaders || this.getBaseHeaders());
              return [4, this.authTokenValid() || !this.isServerConfigured() ? this.getAuthToken() : this._getAuthTokenPromise || this.startLogin()];
            case 1:
              tok = _a.sent();
              headers.Authorization = "Bearer ".concat(tok);
              return [2, headers];
          }
        });
      });
    };
    return AbstractClient2;
  }();

  // ../js-upload-api/dist/Client.js
  var __extends2 = function() {
    var extendStatics2 = function(d, b) {
      extendStatics2 = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
        d2.__proto__ = b2;
      } || function(d2, b2) {
        for (var p in b2)
          if (Object.prototype.hasOwnProperty.call(b2, p))
            d2[p] = b2[p];
      };
      return extendStatics2(d, b);
    };
    return function(d, b) {
      if (typeof b !== "function" && b !== null)
        throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
      extendStatics2(d, b);
      function __() {
        this.constructor = d;
      }
      d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
  }();
  var __assign3 = function() {
    __assign3 = Object.assign || function(t) {
      for (var s, i = 1, n = arguments.length; i < n; i++) {
        s = arguments[i];
        for (var p in s)
          if (Object.prototype.hasOwnProperty.call(s, p))
            t[p] = s[p];
      }
      return t;
    };
    return __assign3.apply(this, arguments);
  };
  var __awaiter2 = function(thisArg, _arguments, P, generator) {
    function adopt(value) {
      return value instanceof P ? value : new P(function(resolve) {
        resolve(value);
      });
    }
    return new (P || (P = Promise))(function(resolve, reject) {
      function fulfilled(value) {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      }
      function rejected(value) {
        try {
          step(generator["throw"](value));
        } catch (e) {
          reject(e);
        }
      }
      function step(result) {
        result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected);
      }
      step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
  };
  var __generator2 = function(thisArg, body) {
    var _ = { label: 0, sent: function() {
      if (t[0] & 1)
        throw t[1];
      return t[1];
    }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() {
      return this;
    }), g;
    function verb(n) {
      return function(v) {
        return step([n, v]);
      };
    }
    function step(op) {
      if (f)
        throw new TypeError("Generator is already executing.");
      while (_)
        try {
          if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done)
            return t;
          if (y = 0, t)
            op = [op[0] & 2, t.value];
          switch (op[0]) {
            case 0:
            case 1:
              t = op;
              break;
            case 4:
              _.label++;
              return { value: op[1], done: false };
            case 5:
              _.label++;
              y = op[1];
              op = [0];
              continue;
            case 7:
              op = _.ops.pop();
              _.trys.pop();
              continue;
            default:
              if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
                _ = 0;
                continue;
              }
              if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
                _.label = op[1];
                break;
              }
              if (op[0] === 6 && _.label < t[1]) {
                _.label = t[1];
                t = op;
                break;
              }
              if (t && _.label < t[2]) {
                _.label = t[2];
                _.ops.push(op);
                break;
              }
              if (t[2])
                _.ops.pop();
              _.trys.pop();
              continue;
          }
          op = body.call(thisArg, _);
        } catch (e) {
          op = [6, e];
          y = 0;
        } finally {
          f = t = 0;
        }
      if (op[0] & 5)
        throw op[1];
      return { value: op[0] ? op[1] : void 0, done: true };
    }
  };
  var AUTH_API_ENDPOINT = "api/v2/auth/token/generate";
  var Client = function(_super) {
    __extends2(Client3, _super);
    function Client3(username, password, org, protocol, host, clientProtocolHostname, fetch2, version, agent, requestOptions) {
      if (protocol === void 0) {
        protocol = "https";
      }
      if (host === void 0) {
        host = "hub.graphistry.com";
      }
      if (agent === void 0) {
        agent = "@graphistry/js-upload-api";
      }
      var _this = _super.call(this, org, protocol, host, clientProtocolHostname, fetch2, version, agent, requestOptions) || this;
      _this.username = username;
      _this._password = password;
      if (_this.isServerConfigured()) {
        _this.startLogin();
      }
      return _this;
    }
    Client3.prototype.isServerConfigured = function() {
      return (this.username || "") !== "" && (this._password || "") !== "" && (this.host || "") !== "";
    };
    Client3.prototype.checkStale = function(username, password, protocol, host, clientProtocolHostname) {
      if (this.username !== username) {
        return true;
      }
      if (this._password !== password) {
        return true;
      }
      if (this.protocol !== protocol) {
        return true;
      }
      if (this.host !== host) {
        return true;
      }
      if (this.clientProtocolHostname !== (clientProtocolHostname || "".concat(protocol, "://").concat(host))) {
        return true;
      }
      return false;
    };
    Client3.prototype.getAuthToken = function(force) {
      if (force === void 0) {
        force = false;
      }
      return __awaiter2(this, void 0, void 0, function() {
        var response, authStatus, error_1, tok;
        return __generator2(this, function(_a) {
          switch (_a.label) {
            case 0:
              if (!force && this.authTokenValid()) {
                return [2, this.validateToken(this._token, AUTH_API_ENDPOINT)];
              }
              if (!this.isServerConfigured()) {
                throw new Error("Invalid username or password");
              }
              if (!(!force && this._getAuthTokenPromise))
                return [3, 2];
              return [4, this._getAuthTokenPromise];
            case 1:
              return [2, _a.sent()];
            case 2:
              return [4, this.postToApi(AUTH_API_ENDPOINT, __assign3({ username: this.username, password: this._password }, this.org ? { org_name: this.org } : {}), this.getBaseHeaders())];
            case 3:
              response = _a.sent();
              authStatus = response.status;
              _a.label = 4;
            case 4:
              _a.trys.push([4, 6, , 7]);
              return [4, this.readJson(response, AUTH_API_ENDPOINT)];
            case 5:
              response = _a.sent();
              return [3, 7];
            case 6:
              error_1 = _a.sent();
              throw this.asAuthError(error_1);
            case 7:
              if (!response || !response.token) {
                throw new GraphistryAuthError("Auth token failure", {
                  url: AUTH_API_ENDPOINT,
                  status: authStatus || 200,
                  response
                });
              }
              tok = this.validateToken(response.token, AUTH_API_ENDPOINT, authStatus);
              this._token = tok;
              return [2, tok];
          }
        });
      });
    };
    Client3.prototype.fetchToken = function(username, password, org, protocol, host) {
      if (protocol === void 0) {
        protocol = "https";
      }
      if (host === void 0) {
        host = "hub.graphistry.com";
      }
      return __awaiter2(this, void 0, void 0, function() {
        var response, authStatus, error_2;
        return __generator2(this, function(_a) {
          switch (_a.label) {
            case 0:
              return [4, this.postToApi(AUTH_API_ENDPOINT, __assign3({ username, password }, org ? { org_name: org } : {}), this.getBaseHeaders(), "".concat(protocol, "://").concat(host, "/"))];
            case 1:
              response = _a.sent();
              authStatus = response.status;
              _a.label = 2;
            case 2:
              _a.trys.push([2, 4, , 5]);
              return [4, this.readJson(response, AUTH_API_ENDPOINT)];
            case 3:
              response = _a.sent();
              return [3, 5];
            case 4:
              error_2 = _a.sent();
              throw this.asAuthError(error_2);
            case 5:
              if (!response || !response.token) {
                throw new GraphistryAuthError("Auth token failure", {
                  url: AUTH_API_ENDPOINT,
                  status: authStatus || 200,
                  response
                });
              }
              return [2, this.validateToken(response.token, AUTH_API_ENDPOINT, authStatus)];
          }
        });
      });
    };
    return Client3;
  }(AbstractClient);

  // ../js-upload-api/dist/ClientPKey.js
  var __extends3 = function() {
    var extendStatics2 = function(d, b) {
      extendStatics2 = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
        d2.__proto__ = b2;
      } || function(d2, b2) {
        for (var p in b2)
          if (Object.prototype.hasOwnProperty.call(b2, p))
            d2[p] = b2[p];
      };
      return extendStatics2(d, b);
    };
    return function(d, b) {
      if (typeof b !== "function" && b !== null)
        throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
      extendStatics2(d, b);
      function __() {
        this.constructor = d;
      }
      d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
  }();
  var __assign4 = function() {
    __assign4 = Object.assign || function(t) {
      for (var s, i = 1, n = arguments.length; i < n; i++) {
        s = arguments[i];
        for (var p in s)
          if (Object.prototype.hasOwnProperty.call(s, p))
            t[p] = s[p];
      }
      return t;
    };
    return __assign4.apply(this, arguments);
  };
  var __awaiter3 = function(thisArg, _arguments, P, generator) {
    function adopt(value) {
      return value instanceof P ? value : new P(function(resolve) {
        resolve(value);
      });
    }
    return new (P || (P = Promise))(function(resolve, reject) {
      function fulfilled(value) {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      }
      function rejected(value) {
        try {
          step(generator["throw"](value));
        } catch (e) {
          reject(e);
        }
      }
      function step(result) {
        result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected);
      }
      step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
  };
  var __generator3 = function(thisArg, body) {
    var _ = { label: 0, sent: function() {
      if (t[0] & 1)
        throw t[1];
      return t[1];
    }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() {
      return this;
    }), g;
    function verb(n) {
      return function(v) {
        return step([n, v]);
      };
    }
    function step(op) {
      if (f)
        throw new TypeError("Generator is already executing.");
      while (_)
        try {
          if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done)
            return t;
          if (y = 0, t)
            op = [op[0] & 2, t.value];
          switch (op[0]) {
            case 0:
            case 1:
              t = op;
              break;
            case 4:
              _.label++;
              return { value: op[1], done: false };
            case 5:
              _.label++;
              y = op[1];
              op = [0];
              continue;
            case 7:
              op = _.ops.pop();
              _.trys.pop();
              continue;
            default:
              if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
                _ = 0;
                continue;
              }
              if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
                _.label = op[1];
                break;
              }
              if (op[0] === 6 && _.label < t[1]) {
                _.label = t[1];
                t = op;
                break;
              }
              if (t && _.label < t[2]) {
                _.label = t[2];
                _.ops.push(op);
                break;
              }
              if (t[2])
                _.ops.pop();
              _.trys.pop();
              continue;
          }
          op = body.call(thisArg, _);
        } catch (e) {
          op = [6, e];
          y = 0;
        } finally {
          f = t = 0;
        }
      if (op[0] & 5)
        throw op[1];
      return { value: op[0] ? op[1] : void 0, done: true };
    }
  };
  var AUTH_API_ENDPOINT2 = "api/v2/auth/pkey/jwt/";
  var ClientPKey = function(_super) {
    __extends3(ClientPKey3, _super);
    function ClientPKey3(personalKeyId, personalKeySecret, org, protocol, host, clientProtocolHostname, fetch2, version, agent, requestOptions) {
      if (protocol === void 0) {
        protocol = "https";
      }
      if (host === void 0) {
        host = "hub.graphistry.com";
      }
      if (agent === void 0) {
        agent = "@graphistry/js-upload-api";
      }
      var _this = _super.call(this, org, protocol, host, clientProtocolHostname, fetch2, version, agent, requestOptions) || this;
      _this.personalKeyId = personalKeyId;
      _this._personalKeySecret = personalKeySecret;
      if (_this.isServerConfigured()) {
        _this.startLogin();
      }
      return _this;
    }
    ClientPKey3.prototype.isServerConfigured = function() {
      return (this.personalKeyId || "") !== "" && (this._personalKeySecret || "") !== "" && (this.host || "") !== "";
    };
    ClientPKey3.prototype.checkStale = function(personalKeyId, personalKeySecret, protocol, host, clientProtocolHostname) {
      if (this.personalKeyId !== personalKeyId) {
        return true;
      }
      if (this._personalKeySecret !== personalKeySecret) {
        return true;
      }
      if (this.protocol !== protocol) {
        return true;
      }
      if (this.host !== host) {
        return true;
      }
      if (this.clientProtocolHostname !== (clientProtocolHostname || "".concat(protocol, "://").concat(host))) {
        return true;
      }
      return false;
    };
    ClientPKey3.prototype.getPKeyString = function(id, secret) {
      return "PersonalKey ".concat(id, ":").concat(secret);
    };
    ClientPKey3.prototype.getAuthToken = function(force) {
      if (force === void 0) {
        force = false;
      }
      return __awaiter3(this, void 0, void 0, function() {
        var response, authStatus, error_1, tok;
        return __generator3(this, function(_a) {
          switch (_a.label) {
            case 0:
              if (!force && this.authTokenValid()) {
                return [2, this.validateToken(this._token, AUTH_API_ENDPOINT2)];
              }
              if (!this.isServerConfigured()) {
                throw new Error("Invalid personalKeyId or personalKeySecret");
              }
              if (!(!force && this._getAuthTokenPromise))
                return [3, 2];
              return [4, this._getAuthTokenPromise];
            case 1:
              return [2, _a.sent()];
            case 2:
              return [4, this.postToApi(AUTH_API_ENDPOINT2, __assign4({}, this.org ? { org_name: this.org } : {}), __assign4({ "Authorization": this.getPKeyString(this.personalKeyId, this._personalKeySecret) }, this.getBaseHeaders()))];
            case 3:
              response = _a.sent();
              if (!(response.status === 405))
                return [3, 5];
              if (this.org) {
                console.warn("Host does not support org auth via PKey, use username/password auth instead");
              }
              return [4, this.getToApi(AUTH_API_ENDPOINT2, {
                "Authorization": this.getPKeyString(this.personalKeyId, this._personalKeySecret)
              })];
            case 4:
              response = _a.sent();
              _a.label = 5;
            case 5:
              authStatus = response.status;
              _a.label = 6;
            case 6:
              _a.trys.push([6, 8, , 9]);
              return [4, this.readJson(response, AUTH_API_ENDPOINT2)];
            case 7:
              response = _a.sent();
              return [3, 9];
            case 8:
              error_1 = _a.sent();
              throw this.asAuthError(error_1);
            case 9:
              if (!response || !response.token) {
                throw new GraphistryAuthError("Auth token failure", {
                  url: AUTH_API_ENDPOINT2,
                  status: authStatus || 200,
                  response
                });
              }
              tok = this.validateToken(response.token, AUTH_API_ENDPOINT2, authStatus);
              this._token = tok;
              return [2, tok];
          }
        });
      });
    };
    ClientPKey3.prototype.fetchToken = function(personalKeyId, personalKeySecret, org, protocol, host) {
      if (protocol === void 0) {
        protocol = "https";
      }
      if (host === void 0) {
        host = "hub.graphistry.com";
      }
      return __awaiter3(this, void 0, void 0, function() {
        var response, authStatus, error_2;
        return __generator3(this, function(_a) {
          switch (_a.label) {
            case 0:
              return [4, this.postToApi(AUTH_API_ENDPOINT2, __assign4({}, org ? { org_name: org } : {}), __assign4({ "Authorization": this.getPKeyString(personalKeyId, personalKeySecret) }, this.getBaseHeaders()), "".concat(protocol, "://").concat(host, "/"))];
            case 1:
              response = _a.sent();
              if (!(response.status === 405))
                return [3, 3];
              if (org) {
                console.warn("Host does not support org auth via PKey, use username/password auth instead");
              }
              return [4, this.getToApi(AUTH_API_ENDPOINT2, {
                "Authorization": this.getPKeyString(personalKeyId, personalKeySecret)
              }, "".concat(protocol, "://").concat(host, "/"))];
            case 2:
              response = _a.sent();
              _a.label = 3;
            case 3:
              authStatus = response.status;
              _a.label = 4;
            case 4:
              _a.trys.push([4, 6, , 7]);
              return [4, this.readJson(response, AUTH_API_ENDPOINT2)];
            case 5:
              response = _a.sent();
              return [3, 7];
            case 6:
              error_2 = _a.sent();
              throw this.asAuthError(error_2);
            case 7:
              if (!response || !response.token) {
                throw new GraphistryAuthError("Auth token failure", {
                  url: AUTH_API_ENDPOINT2,
                  status: authStatus || 200,
                  response
                });
              }
              return [2, this.validateToken(response.token, AUTH_API_ENDPOINT2, authStatus)];
          }
        });
      });
    };
    return ClientPKey3;
  }(AbstractClient);

  // ../js-upload-api/dist/validation.js
  function validateResponseID(value, label) {
    if (typeof value !== "string" || value.length === 0) {
      throw new Error("Invalid ".concat(label, " response"));
    }
    return value;
  }

  // ../js-upload-api/dist/File.js
  var __extends4 = function() {
    var extendStatics2 = function(d, b) {
      extendStatics2 = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
        d2.__proto__ = b2;
      } || function(d2, b2) {
        for (var p in b2)
          if (Object.prototype.hasOwnProperty.call(b2, p))
            d2[p] = b2[p];
      };
      return extendStatics2(d, b);
    };
    return function(d, b) {
      if (typeof b !== "function" && b !== null)
        throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
      extendStatics2(d, b);
      function __() {
        this.constructor = d;
      }
      d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
  }();
  var __assign5 = function() {
    __assign5 = Object.assign || function(t) {
      for (var s, i = 1, n = arguments.length; i < n; i++) {
        s = arguments[i];
        for (var p in s)
          if (Object.prototype.hasOwnProperty.call(s, p))
            t[p] = s[p];
      }
      return t;
    };
    return __assign5.apply(this, arguments);
  };
  var __awaiter4 = function(thisArg, _arguments, P, generator) {
    function adopt(value) {
      return value instanceof P ? value : new P(function(resolve) {
        resolve(value);
      });
    }
    return new (P || (P = Promise))(function(resolve, reject) {
      function fulfilled(value) {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      }
      function rejected(value) {
        try {
          step(generator["throw"](value));
        } catch (e) {
          reject(e);
        }
      }
      function step(result) {
        result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected);
      }
      step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
  };
  var __generator4 = function(thisArg, body) {
    var _ = { label: 0, sent: function() {
      if (t[0] & 1)
        throw t[1];
      return t[1];
    }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() {
      return this;
    }), g;
    function verb(n) {
      return function(v) {
        return step([n, v]);
      };
    }
    function step(op) {
      if (f)
        throw new TypeError("Generator is already executing.");
      while (_)
        try {
          if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done)
            return t;
          if (y = 0, t)
            op = [op[0] & 2, t.value];
          switch (op[0]) {
            case 0:
            case 1:
              t = op;
              break;
            case 4:
              _.label++;
              return { value: op[1], done: false };
            case 5:
              _.label++;
              y = op[1];
              op = [0];
              continue;
            case 7:
              op = _.ops.pop();
              _.trys.pop();
              continue;
            default:
              if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
                _ = 0;
                continue;
              }
              if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
                _.label = op[1];
                break;
              }
              if (op[0] === 6 && _.label < t[1]) {
                _.label = t[1];
                t = op;
                break;
              }
              if (t && _.label < t[2]) {
                _.label = t[2];
                _.ops.push(op);
                break;
              }
              if (t[2])
                _.ops.pop();
              _.trys.pop();
              continue;
          }
          op = body.call(thisArg, _);
        } catch (e) {
          op = [6, e];
          y = 0;
        } finally {
          f = t = 0;
        }
      if (op[0] & 5)
        throw op[1];
      return { value: op[0] ? op[1] : void 0, done: true };
    }
  };
  function responseFromError(error) {
    return error instanceof GraphistryApiError && error.response !== void 0 ? error.response : error;
  }
  var FileType;
  (function(FileType2) {
    FileType2[FileType2["Node"] = 0] = "Node";
    FileType2[FileType2["Edge"] = 1] = "Edge";
  })(FileType || (FileType = {}));
  var File = function() {
    function File3(type, data, fileFormat, name, createOpts, uploadUrlOpts) {
      if (data === void 0) {
        data = void 0;
      }
      if (fileFormat === void 0) {
        fileFormat = "json";
      }
      if (name === void 0) {
        name = "my file";
      }
      if (createOpts === void 0) {
        createOpts = {};
      }
      if (uploadUrlOpts === void 0) {
        uploadUrlOpts = "";
      }
      this._fileCreated = false;
      this._fileUploaded = false;
      this._fileValidated = false;
      if (typeof data == "string") {
        this._fileID = data;
        this._fileCreated = true;
        this._fileUploaded = true;
        this._fileValidated = true;
      } else {
        this._data = data;
      }
      this.createOpts = createOpts;
      this.uploadUrlOpts = uploadUrlOpts;
      this.fileFormat = fileFormat;
      this.name = name;
      this.type = type;
    }
    Object.defineProperty(File3.prototype, "data", {
      get: function() {
        return this._data;
      },
      enumerable: false,
      configurable: true
    });
    Object.defineProperty(File3.prototype, "fileID", {
      get: function() {
        return this._fileID;
      },
      enumerable: false,
      configurable: true
    });
    Object.defineProperty(File3.prototype, "fileCreated", {
      get: function() {
        return this._fileCreated;
      },
      enumerable: false,
      configurable: true
    });
    Object.defineProperty(File3.prototype, "fileCreateResponse", {
      get: function() {
        return this._fileCreateResponse;
      },
      enumerable: false,
      configurable: true
    });
    Object.defineProperty(File3.prototype, "fileUploaded", {
      get: function() {
        return this._fileUploaded;
      },
      enumerable: false,
      configurable: true
    });
    Object.defineProperty(File3.prototype, "fileValidated", {
      get: function() {
        return this._fileValidated;
      },
      enumerable: false,
      configurable: true
    });
    Object.defineProperty(File3.prototype, "fileUploadResponse", {
      get: function() {
        return this._fileUploadResponse;
      },
      enumerable: false,
      configurable: true
    });
    File3.prototype.upload = function(client, force) {
      if (force === void 0) {
        force = false;
      }
      return __awaiter4(this, void 0, void 0, function() {
        return __generator4(this, function(_a) {
          switch (_a.label) {
            case 0:
              if (!client) {
                throw new Error("No client provided");
              }
              return [4, this.createFile(client, force)];
            case 1:
              _a.sent();
              if (!this._fileID) {
                throw new Error("Unexpected file creation response, check file._fileCreateResponse");
              }
              return [4, this.uploadData(client, force)];
            case 2:
              _a.sent();
              if (!this._fileUploaded) {
                throw new Error("Unexpected file upload response, check file._fileUploadResponse");
              }
              if (!this._fileValidated) {
                throw new Error("Unexpected file validation response, check file._fileValidateResponse");
              }
              return [2, this];
          }
        });
      });
    };
    File3.prototype.createFile = function(client, force) {
      if (force === void 0) {
        force = false;
      }
      return __awaiter4(this, void 0, void 0, function() {
        var fileJsonResults, error_1;
        return __generator4(this, function(_a) {
          switch (_a.label) {
            case 0:
              if (!force && this._fileCreated) {
                return [2, this._fileCreated];
              }
              _a.label = 1;
            case 1:
              _a.trys.push([1, 3, , 4]);
              return [4, client.post("api/v2/files/", __assign5(__assign5({ file_type: this.fileFormat }, client.org ? { org_name: client.org } : {}), this.createOpts))];
            case 2:
              fileJsonResults = _a.sent();
              return [3, 4];
            case 3:
              error_1 = _a.sent();
              this._fileCreateResponse = responseFromError(error_1);
              throw error_1;
            case 4:
              this._fileCreateResponse = fileJsonResults;
              this._fileID = validateResponseID(fileJsonResults.file_id, "file_id");
              this._fileCreated = true;
              return [2, fileJsonResults];
          }
        });
      });
    };
    File3.prototype.uploadData = function(client, force) {
      if (force === void 0) {
        force = false;
      }
      return __awaiter4(this, void 0, void 0, function() {
        var results, error_2;
        return __generator4(this, function(_a) {
          switch (_a.label) {
            case 0:
              if (!force && this._fileUploaded) {
                return [2, this._fileUploaded];
              }
              this.fillMetadata(this._data, client);
              _a.label = 1;
            case 1:
              _a.trys.push([1, 3, , 4]);
              return [4, client.post("api/v2/upload/files/".concat(this._fileID).concat(this.uploadUrlOpts ? "?".concat(this.uploadUrlOpts) : ""), this._data, this.fileFormat != "json" ? {} : void 0)];
            case 2:
              results = _a.sent();
              return [3, 4];
            case 3:
              error_2 = _a.sent();
              this._fileUploadResponse = responseFromError(error_2);
              throw error_2;
            case 4:
              this._fileUploadResponse = results;
              this._fileUploaded = Boolean(results.is_uploaded);
              this._fileValidated = Boolean(results.is_valid);
              return [2, results];
          }
        });
      });
    };
    File3.prototype.setData = function(data) {
      if (this._fileUploaded) {
        throw new Error("Cannot set data after file has been successfully uploaded");
      }
      this._data = data;
    };
    File3.prototype.fillMetadata = function(data, client) {
      if (!data) {
        throw new Error("No data to fill metadata; call setData() first or provide to File constructor");
      }
      if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
        return;
      }
      if (!data["agent_name"]) {
        data["agent_name"] = client.agent;
      }
      if (!data["agent_version"]) {
        data["agent_version"] = client.version;
      }
    };
    return File3;
  }();
  var EdgeFile = function(_super) {
    __extends4(EdgeFile3, _super);
    function EdgeFile3(data, fileFormat, name, createOpts, urlOpts) {
      if (data === void 0) {
        data = void 0;
      }
      if (fileFormat === void 0) {
        fileFormat = "json";
      }
      if (name === void 0) {
        name = "my file";
      }
      if (createOpts === void 0) {
        createOpts = {};
      }
      if (urlOpts === void 0) {
        urlOpts = "";
      }
      return _super.call(this, FileType.Edge, data, fileFormat, name, createOpts, urlOpts) || this;
    }
    return EdgeFile3;
  }(File);
  var NodeFile = function(_super) {
    __extends4(NodeFile3, _super);
    function NodeFile3(data, fileFormat, name, createOpts, urlOpts) {
      if (data === void 0) {
        data = void 0;
      }
      if (fileFormat === void 0) {
        fileFormat = "json";
      }
      if (name === void 0) {
        name = "my file";
      }
      if (createOpts === void 0) {
        createOpts = {};
      }
      if (urlOpts === void 0) {
        urlOpts = "";
      }
      return _super.call(this, FileType.Node, data, fileFormat, name, createOpts, urlOpts) || this;
    }
    return NodeFile3;
  }(File);

  // ../js-upload-api/dist/Privacy.js
  var __awaiter5 = function(thisArg, _arguments, P, generator) {
    function adopt(value) {
      return value instanceof P ? value : new P(function(resolve) {
        resolve(value);
      });
    }
    return new (P || (P = Promise))(function(resolve, reject) {
      function fulfilled(value) {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      }
      function rejected(value) {
        try {
          step(generator["throw"](value));
        } catch (e) {
          reject(e);
        }
      }
      function step(result) {
        result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected);
      }
      step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
  };
  var __generator5 = function(thisArg, body) {
    var _ = { label: 0, sent: function() {
      if (t[0] & 1)
        throw t[1];
      return t[1];
    }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() {
      return this;
    }), g;
    function verb(n) {
      return function(v) {
        return step([n, v]);
      };
    }
    function step(op) {
      if (f)
        throw new TypeError("Generator is already executing.");
      while (_)
        try {
          if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done)
            return t;
          if (y = 0, t)
            op = [op[0] & 2, t.value];
          switch (op[0]) {
            case 0:
            case 1:
              t = op;
              break;
            case 4:
              _.label++;
              return { value: op[1], done: false };
            case 5:
              _.label++;
              y = op[1];
              op = [0];
              continue;
            case 7:
              op = _.ops.pop();
              _.trys.pop();
              continue;
            default:
              if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
                _ = 0;
                continue;
              }
              if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
                _.label = op[1];
                break;
              }
              if (op[0] === 6 && _.label < t[1]) {
                _.label = t[1];
                t = op;
                break;
              }
              if (t && _.label < t[2]) {
                _.label = t[2];
                _.ops.push(op);
                break;
              }
              if (t[2])
                _.ops.pop();
              _.trys.pop();
              continue;
          }
          op = body.call(thisArg, _);
        } catch (e) {
          op = [6, e];
          y = 0;
        } finally {
          f = t = 0;
        }
      if (op[0] & 5)
        throw op[1];
      return { value: op[0] ? op[1] : void 0, done: true };
    }
  };
  var friendlyActionToRaw = {
    "view": "10",
    "edit": "20",
    "share": "30"
  };
  var Privacy = function() {
    function Privacy2(id, kind, mode, modeAction, invitedUsers, notify, message) {
      if (kind === void 0) {
        kind = "dataset";
      }
      if (mode === void 0) {
        mode = "private";
      }
      if (invitedUsers === void 0) {
        invitedUsers = [];
      }
      if (notify === void 0) {
        notify = false;
      }
      if (message === void 0) {
        message = "";
      }
      this.id = id;
      this.kind = kind;
      this.mode = mode;
      this.modeAction = modeAction ? friendlyActionToRaw[modeAction] : this.mode === "private" ? friendlyActionToRaw["edit"] : friendlyActionToRaw["view"];
      this.invitedUsers = invitedUsers;
      this.notify = notify;
      this.message = message;
    }
    Privacy2.prototype.upload = function(client) {
      return __awaiter5(this, void 0, void 0, function() {
        var opts, resp, error_1, body, message, wrappedError;
        return __generator5(this, function(_a) {
          switch (_a.label) {
            case 0:
              if (!client) {
                throw new Error("No client provided");
              }
              if (!client.authTokenValid() && !client.isServerConfigured()) {
                throw new Error("Client is not configured, set token or creds");
              }
              opts = {
                obj_pk: this.id,
                obj_type: this.kind,
                mode: this.mode,
                notify: this.notify,
                invited_users: this.invitedUsers,
                mode_action: this.modeAction,
                message: this.message
              };
              _a.label = 1;
            case 1:
              _a.trys.push([1, 3, , 4]);
              return [4, client.post("api/v2/share/link/", opts)];
            case 2:
              resp = _a.sent();
              return [3, 4];
            case 3:
              error_1 = _a.sent();
              if (error_1 instanceof GraphistryHttpError) {
                body = error_1.response;
                message = typeof body === "object" && body !== null && "message" in body ? body.message : void 0;
                console.error("Privacy.upload error: ".concat(message));
                wrappedError = new Error("Privacy upload failed");
                Object.assign(wrappedError, { cause: error_1 });
                throw wrappedError;
              }
              throw error_1;
            case 4:
              if (resp.status != "OK") {
                console.error("Privacy.upload error: ".concat(resp.message));
                throw new Error("Privacy upload failed");
              }
              return [2, this];
          }
        });
      });
    };
    return Privacy2;
  }();

  // ../js-upload-api/dist/Dataset.js
  var __assign6 = function() {
    __assign6 = Object.assign || function(t) {
      for (var s, i = 1, n = arguments.length; i < n; i++) {
        s = arguments[i];
        for (var p in s)
          if (Object.prototype.hasOwnProperty.call(s, p))
            t[p] = s[p];
      }
      return t;
    };
    return __assign6.apply(this, arguments);
  };
  var __awaiter6 = function(thisArg, _arguments, P, generator) {
    function adopt(value) {
      return value instanceof P ? value : new P(function(resolve) {
        resolve(value);
      });
    }
    return new (P || (P = Promise))(function(resolve, reject) {
      function fulfilled(value) {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      }
      function rejected(value) {
        try {
          step(generator["throw"](value));
        } catch (e) {
          reject(e);
        }
      }
      function step(result) {
        result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected);
      }
      step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
  };
  var __generator6 = function(thisArg, body) {
    var _ = { label: 0, sent: function() {
      if (t[0] & 1)
        throw t[1];
      return t[1];
    }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() {
      return this;
    }), g;
    function verb(n) {
      return function(v) {
        return step([n, v]);
      };
    }
    function step(op) {
      if (f)
        throw new TypeError("Generator is already executing.");
      while (_)
        try {
          if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done)
            return t;
          if (y = 0, t)
            op = [op[0] & 2, t.value];
          switch (op[0]) {
            case 0:
            case 1:
              t = op;
              break;
            case 4:
              _.label++;
              return { value: op[1], done: false };
            case 5:
              _.label++;
              y = op[1];
              op = [0];
              continue;
            case 7:
              op = _.ops.pop();
              _.trys.pop();
              continue;
            default:
              if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
                _ = 0;
                continue;
              }
              if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
                _.label = op[1];
                break;
              }
              if (op[0] === 6 && _.label < t[1]) {
                _.label = t[1];
                t = op;
                break;
              }
              if (t && _.label < t[2]) {
                _.label = t[2];
                _.ops.push(op);
                break;
              }
              if (t[2])
                _.ops.pop();
              _.trys.pop();
              continue;
          }
          op = body.call(thisArg, _);
        } catch (e) {
          op = [6, e];
          y = 0;
        } finally {
          f = t = 0;
        }
      if (op[0] & 5)
        throw op[1];
      return { value: op[0] ? op[1] : void 0, done: true };
    }
  };
  var Dataset = function() {
    function Dataset3(bindings, edgeFiles, nodeFiles, urlOpts) {
      if (bindings === void 0) {
        bindings = {};
      }
      if (edgeFiles === void 0) {
        edgeFiles = [];
      }
      if (nodeFiles === void 0) {
        nodeFiles = [];
      }
      if (urlOpts === void 0) {
        urlOpts = {};
      }
      this.bindings = bindings;
      this.edgeFiles = edgeFiles instanceof EdgeFile ? [edgeFiles] : edgeFiles;
      this.nodeFiles = nodeFiles instanceof NodeFile ? [nodeFiles] : nodeFiles;
      this.urlOpts = urlOpts;
      for (var _i = 0, _a = this.edgeFiles; _i < _a.length; _i++) {
        var edgeFile = _a[_i];
        if (!edgeFile.fileFormat) {
          throw new Error("Edge file must have a fileType");
        }
      }
      for (var _b = 0, _c = this.nodeFiles; _b < _c.length; _b++) {
        var nodeFile = _c[_b];
        if (!nodeFile.fileFormat) {
          throw new Error("Node file must have a fileType");
        }
      }
    }
    Object.defineProperty(Dataset3.prototype, "datasetID", {
      get: function() {
        return this._datasetID;
      },
      enumerable: false,
      configurable: true
    });
    Dataset3.prototype.getCreateDatasetResponse = function() {
      return this._createDatasetResponse;
    };
    Object.defineProperty(Dataset3.prototype, "datasetURL", {
      get: function() {
        var _this = this;
        if (!this._datasetID) {
          throw new Error("No dataset ID yet");
        }
        if (!this._usedClientProtocolHostname) {
          throw new Error("No client protocol hostname yet");
        }
        var xtra = Object.keys(this.urlOpts).length ? "&".concat(Object.keys(this.urlOpts).map(function(k) {
          return "".concat(encodeURIComponent(k), "=").concat(encodeURIComponent(String(_this.urlOpts[k])));
        }).join("&")) : "";
        return "".concat(this._usedClientProtocolHostname, "/graph/graph.html?dataset=").concat(encodeURIComponent(this._datasetID)).concat(xtra);
      },
      enumerable: false,
      configurable: true
    });
    Dataset3.prototype.upload = function(client) {
      return __awaiter6(this, void 0, void 0, function() {
        var fileBindings, bindings;
        var _this = this;
        return __generator6(this, function(_a) {
          switch (_a.label) {
            case 0:
              if (!client) {
                throw new Error("No client provided");
              }
              if (!client.authTokenValid() && !client.isServerConfigured()) {
                throw new Error("Client is not configured, set token or creds");
              }
              return [4, Promise.all(this.nodeFiles.concat(this.edgeFiles).map(function(file) {
                return __awaiter6(_this, void 0, void 0, function() {
                  var response, results;
                  return __generator6(this, function(_a2) {
                    switch (_a2.label) {
                      case 0:
                        return [4, file.createFile(client)];
                      case 1:
                        response = _a2.sent();
                        if (!response) {
                          throw new Error("File creation failed 1");
                        }
                        return [4, file.uploadData(client)];
                      case 2:
                        results = _a2.sent();
                        if (!file.fileUploaded || results !== true && !file.fileValidated) {
                          throw new Error("File upload failed 2, check file.fileUploadResponse");
                        }
                        return [2, file];
                    }
                  });
                });
              }))];
            case 1:
              _a.sent();
              fileBindings = {
                node_files: this.nodeFiles.map(function(file) {
                  return file.fileID;
                }),
                edge_files: this.edgeFiles.map(function(file) {
                  return file.fileID;
                })
              };
              bindings = __assign6(__assign6(__assign6({}, client.org ? { org_name: client.org } : {}), fileBindings), this.bindings);
              return [4, this.createDataset(client, bindings)];
            case 2:
              _a.sent();
              return [2, this];
          }
        });
      });
    };
    Dataset3.prototype.createDataset = function(client, bindings) {
      var _a;
      return __awaiter6(this, void 0, void 0, function() {
        var dataJsonResults, error_1, datasetID;
        return __generator6(this, function(_b) {
          switch (_b.label) {
            case 0:
              this.fillMetadata(bindings, client);
              _b.label = 1;
            case 1:
              _b.trys.push([1, 3, , 4]);
              return [4, client.post("api/v2/upload/datasets/", bindings)];
            case 2:
              dataJsonResults = _b.sent();
              return [3, 4];
            case 3:
              error_1 = _b.sent();
              this._createDatasetResponse = error_1 instanceof GraphistryApiError && error_1.response !== void 0 ? error_1.response : error_1;
              throw error_1;
            case 4:
              this._createDatasetResponse = dataJsonResults;
              datasetID = validateResponseID((_a = dataJsonResults === null || dataJsonResults === void 0 ? void 0 : dataJsonResults.data) === null || _a === void 0 ? void 0 : _a.dataset_id, "dataset_id");
              this._datasetID = datasetID;
              this._usedClientProtocolHostname = client.clientProtocolHostname;
              return [2, datasetID];
          }
        });
      });
    };
    Dataset3.prototype.updateBindings = function(bindings) {
      for (var _i = 0, _a = Object.entries(bindings); _i < _a.length; _i++) {
        var _b = _a[_i], key = _b[0], value = _b[1];
        this.bindings[key] = value;
      }
    };
    Dataset3.prototype.addFile = function(file) {
      if (file.type === FileType.Node) {
        this.nodeFiles.push(file);
      } else if (file.type === FileType.Edge) {
        this.edgeFiles.push(file);
      } else {
        throw new Error("Invalid File Type");
      }
    };
    Dataset3.prototype.fillMetadata = function(data, client) {
      if (!data) {
        throw new Error("No data to fill metadata; call setData() first or provide to File constructor");
      }
      if (!data["metadata"]) {
        data["metadata"] = {};
      }
      var metadata = data["metadata"];
      if (!metadata["agent"]) {
        metadata["agent"] = client.agent;
      }
      if (!metadata["agentversion"]) {
        metadata["agentversion"] = client.version;
      }
      if (!metadata["apiversion"]) {
        metadata["apiversion"] = "3";
      }
    };
    Dataset3.prototype.privacy = function(client, mode, modeAction, invitedUsers, notify, message) {
      if (mode === void 0) {
        mode = "private";
      }
      if (invitedUsers === void 0) {
        invitedUsers = [];
      }
      if (notify === void 0) {
        notify = false;
      }
      if (message === void 0) {
        message = "";
      }
      return __awaiter6(this, void 0, void 0, function() {
        var p;
        return __generator6(this, function(_a) {
          switch (_a.label) {
            case 0:
              if (!this._datasetID) {
                throw new Error("Dataset must be uploaded before setting privacy");
              }
              p = new Privacy(this._datasetID, "dataset", mode, modeAction, invitedUsers, notify, message);
              return [4, p.upload(client)];
            case 1:
              return [2, _a.sent()];
          }
        });
      });
    };
    return Dataset3;
  }();

  // src/frame-policy.js
  function isAllowedFrameEvent(event, frameWindow, expectedOrigin) {
    return Boolean(event && event.data && (!frameWindow || event.source === frameWindow) && (!expectedOrigin || event.origin === expectedOrigin) && (!event.data || event.data.agent === void 0 || event.data.agent === "graphistryjs"));
  }
  function areSameInit(a, b) {
    const samePage = a.frameGeneration != null && b.frameGeneration != null ? a.frameGeneration === b.frameGeneration : a.cacheSignature === b.cacheSignature;
    return a.target === b.target && a.targetOrigin === b.targetOrigin && a.expectedOrigin === b.expectedOrigin && a.subscriptionAPIVersion === b.subscriptionAPIVersion && samePage && a.workbooks === b.workbooks && (a.view == null || b.view == null || a.view === b.view);
  }
  function advanceInitState(previous, next) {
    if (!previous || !areSameInit(previous, next))
      return { state: next, emit: true };
    if (previous.view == null && next.view != null) {
      return { state: __spreadProps(__spreadValues({}, previous), { view: next.view }), emit: false };
    }
    return { state: previous, emit: false };
  }

  // ../../node_modules/tslib/tslib.es6.mjs
  var extendStatics = function(d, b) {
    extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
      d2.__proto__ = b2;
    } || function(d2, b2) {
      for (var p in b2)
        if (Object.prototype.hasOwnProperty.call(b2, p))
          d2[p] = b2[p];
    };
    return extendStatics(d, b);
  };
  function __extends5(d, b) {
    if (typeof b !== "function" && b !== null)
      throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
    extendStatics(d, b);
    function __() {
      this.constructor = d;
    }
    d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
  }
  var __assign7 = function() {
    __assign7 = Object.assign || function __assign8(t) {
      for (var s, i = 1, n = arguments.length; i < n; i++) {
        s = arguments[i];
        for (var p in s)
          if (Object.prototype.hasOwnProperty.call(s, p))
            t[p] = s[p];
      }
      return t;
    };
    return __assign7.apply(this, arguments);
  };
  function __awaiter7(thisArg, _arguments, P, generator) {
    function adopt(value) {
      return value instanceof P ? value : new P(function(resolve) {
        resolve(value);
      });
    }
    return new (P || (P = Promise))(function(resolve, reject) {
      function fulfilled(value) {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      }
      function rejected(value) {
        try {
          step(generator["throw"](value));
        } catch (e) {
          reject(e);
        }
      }
      function step(result) {
        result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected);
      }
      step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
  }
  function __generator7(thisArg, body) {
    var _ = { label: 0, sent: function() {
      if (t[0] & 1)
        throw t[1];
      return t[1];
    }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() {
      return this;
    }), g;
    function verb(n) {
      return function(v) {
        return step([n, v]);
      };
    }
    function step(op) {
      if (f)
        throw new TypeError("Generator is already executing.");
      while (g && (g = 0, op[0] && (_ = 0)), _)
        try {
          if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done)
            return t;
          if (y = 0, t)
            op = [op[0] & 2, t.value];
          switch (op[0]) {
            case 0:
            case 1:
              t = op;
              break;
            case 4:
              _.label++;
              return { value: op[1], done: false };
            case 5:
              _.label++;
              y = op[1];
              op = [0];
              continue;
            case 7:
              op = _.ops.pop();
              _.trys.pop();
              continue;
            default:
              if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
                _ = 0;
                continue;
              }
              if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
                _.label = op[1];
                break;
              }
              if (op[0] === 6 && _.label < t[1]) {
                _.label = t[1];
                t = op;
                break;
              }
              if (t && _.label < t[2]) {
                _.label = t[2];
                _.ops.push(op);
                break;
              }
              if (t[2])
                _.ops.pop();
              _.trys.pop();
              continue;
          }
          op = body.call(thisArg, _);
        } catch (e) {
          op = [6, e];
          y = 0;
        } finally {
          f = t = 0;
        }
      if (op[0] & 5)
        throw op[1];
      return { value: op[0] ? op[1] : void 0, done: true };
    }
  }
  function __values(o) {
    var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
    if (m)
      return m.call(o);
    if (o && typeof o.length === "number")
      return {
        next: function() {
          if (o && i >= o.length)
            o = void 0;
          return { value: o && o[i++], done: !o };
        }
      };
    throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
  }
  function __read(o, n) {
    var m = typeof Symbol === "function" && o[Symbol.iterator];
    if (!m)
      return o;
    var i = m.call(o), r, ar = [], e;
    try {
      while ((n === void 0 || n-- > 0) && !(r = i.next()).done)
        ar.push(r.value);
    } catch (error) {
      e = { error };
    } finally {
      try {
        if (r && !r.done && (m = i["return"]))
          m.call(i);
      } finally {
        if (e)
          throw e.error;
      }
    }
    return ar;
  }
  function __spreadArray(to, from2, pack) {
    if (pack || arguments.length === 2)
      for (var i = 0, l = from2.length, ar; i < l; i++) {
        if (ar || !(i in from2)) {
          if (!ar)
            ar = Array.prototype.slice.call(from2, 0, i);
          ar[i] = from2[i];
        }
      }
    return to.concat(ar || Array.prototype.slice.call(from2));
  }
  function __await(v) {
    return this instanceof __await ? (this.v = v, this) : new __await(v);
  }
  function __asyncGenerator(thisArg, _arguments, generator) {
    if (!Symbol.asyncIterator)
      throw new TypeError("Symbol.asyncIterator is not defined.");
    var g = generator.apply(thisArg, _arguments || []), i, q = [];
    return i = Object.create((typeof AsyncIterator === "function" ? AsyncIterator : Object).prototype), verb("next"), verb("throw"), verb("return", awaitReturn), i[Symbol.asyncIterator] = function() {
      return this;
    }, i;
    function awaitReturn(f) {
      return function(v) {
        return Promise.resolve(v).then(f, reject);
      };
    }
    function verb(n, f) {
      if (g[n]) {
        i[n] = function(v) {
          return new Promise(function(a, b) {
            q.push([n, v, a, b]) > 1 || resume(n, v);
          });
        };
        if (f)
          i[n] = f(i[n]);
      }
    }
    function resume(n, v) {
      try {
        step(g[n](v));
      } catch (e) {
        settle(q[0][3], e);
      }
    }
    function step(r) {
      r.value instanceof __await ? Promise.resolve(r.value.v).then(fulfill, reject) : settle(q[0][2], r);
    }
    function fulfill(value) {
      resume("next", value);
    }
    function reject(value) {
      resume("throw", value);
    }
    function settle(f, v) {
      if (f(v), q.shift(), q.length)
        resume(q[0][0], q[0][1]);
    }
  }
  function __asyncValues(o) {
    if (!Symbol.asyncIterator)
      throw new TypeError("Symbol.asyncIterator is not defined.");
    var m = o[Symbol.asyncIterator], i;
    return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function() {
      return this;
    }, i);
    function verb(n) {
      i[n] = o[n] && function(v) {
        return new Promise(function(resolve, reject) {
          v = o[n](v), settle(resolve, reject, v.done, v.value);
        });
      };
    }
    function settle(resolve, reject, d, v) {
      Promise.resolve(v).then(function(v2) {
        resolve({ value: v2, done: d });
      }, reject);
    }
  }

  // ../../node_modules/rxjs/dist/esm5/internal/util/isFunction.js
  function isFunction(value) {
    return typeof value === "function";
  }

  // ../../node_modules/rxjs/dist/esm5/internal/util/createErrorClass.js
  function createErrorClass(createImpl) {
    var _super = function(instance) {
      Error.call(instance);
      instance.stack = new Error().stack;
    };
    var ctorFunc = createImpl(_super);
    ctorFunc.prototype = Object.create(Error.prototype);
    ctorFunc.prototype.constructor = ctorFunc;
    return ctorFunc;
  }

  // ../../node_modules/rxjs/dist/esm5/internal/util/UnsubscriptionError.js
  var UnsubscriptionError = createErrorClass(function(_super) {
    return function UnsubscriptionErrorImpl(errors) {
      _super(this);
      this.message = errors ? errors.length + " errors occurred during unsubscription:\n" + errors.map(function(err, i) {
        return i + 1 + ") " + err.toString();
      }).join("\n  ") : "";
      this.name = "UnsubscriptionError";
      this.errors = errors;
    };
  });

  // ../../node_modules/rxjs/dist/esm5/internal/util/arrRemove.js
  function arrRemove(arr, item) {
    if (arr) {
      var index = arr.indexOf(item);
      0 <= index && arr.splice(index, 1);
    }
  }

  // ../../node_modules/rxjs/dist/esm5/internal/Subscription.js
  var Subscription = function() {
    function Subscription2(initialTeardown) {
      this.initialTeardown = initialTeardown;
      this.closed = false;
      this._parentage = null;
      this._finalizers = null;
    }
    Subscription2.prototype.unsubscribe = function() {
      var e_1, _a, e_2, _b;
      var errors;
      if (!this.closed) {
        this.closed = true;
        var _parentage = this._parentage;
        if (_parentage) {
          this._parentage = null;
          if (Array.isArray(_parentage)) {
            try {
              for (var _parentage_1 = __values(_parentage), _parentage_1_1 = _parentage_1.next(); !_parentage_1_1.done; _parentage_1_1 = _parentage_1.next()) {
                var parent_1 = _parentage_1_1.value;
                parent_1.remove(this);
              }
            } catch (e_1_1) {
              e_1 = { error: e_1_1 };
            } finally {
              try {
                if (_parentage_1_1 && !_parentage_1_1.done && (_a = _parentage_1.return))
                  _a.call(_parentage_1);
              } finally {
                if (e_1)
                  throw e_1.error;
              }
            }
          } else {
            _parentage.remove(this);
          }
        }
        var initialFinalizer = this.initialTeardown;
        if (isFunction(initialFinalizer)) {
          try {
            initialFinalizer();
          } catch (e) {
            errors = e instanceof UnsubscriptionError ? e.errors : [e];
          }
        }
        var _finalizers = this._finalizers;
        if (_finalizers) {
          this._finalizers = null;
          try {
            for (var _finalizers_1 = __values(_finalizers), _finalizers_1_1 = _finalizers_1.next(); !_finalizers_1_1.done; _finalizers_1_1 = _finalizers_1.next()) {
              var finalizer = _finalizers_1_1.value;
              try {
                execFinalizer(finalizer);
              } catch (err) {
                errors = errors !== null && errors !== void 0 ? errors : [];
                if (err instanceof UnsubscriptionError) {
                  errors = __spreadArray(__spreadArray([], __read(errors)), __read(err.errors));
                } else {
                  errors.push(err);
                }
              }
            }
          } catch (e_2_1) {
            e_2 = { error: e_2_1 };
          } finally {
            try {
              if (_finalizers_1_1 && !_finalizers_1_1.done && (_b = _finalizers_1.return))
                _b.call(_finalizers_1);
            } finally {
              if (e_2)
                throw e_2.error;
            }
          }
        }
        if (errors) {
          throw new UnsubscriptionError(errors);
        }
      }
    };
    Subscription2.prototype.add = function(teardown) {
      var _a;
      if (teardown && teardown !== this) {
        if (this.closed) {
          execFinalizer(teardown);
        } else {
          if (teardown instanceof Subscription2) {
            if (teardown.closed || teardown._hasParent(this)) {
              return;
            }
            teardown._addParent(this);
          }
          (this._finalizers = (_a = this._finalizers) !== null && _a !== void 0 ? _a : []).push(teardown);
        }
      }
    };
    Subscription2.prototype._hasParent = function(parent) {
      var _parentage = this._parentage;
      return _parentage === parent || Array.isArray(_parentage) && _parentage.includes(parent);
    };
    Subscription2.prototype._addParent = function(parent) {
      var _parentage = this._parentage;
      this._parentage = Array.isArray(_parentage) ? (_parentage.push(parent), _parentage) : _parentage ? [_parentage, parent] : parent;
    };
    Subscription2.prototype._removeParent = function(parent) {
      var _parentage = this._parentage;
      if (_parentage === parent) {
        this._parentage = null;
      } else if (Array.isArray(_parentage)) {
        arrRemove(_parentage, parent);
      }
    };
    Subscription2.prototype.remove = function(teardown) {
      var _finalizers = this._finalizers;
      _finalizers && arrRemove(_finalizers, teardown);
      if (teardown instanceof Subscription2) {
        teardown._removeParent(this);
      }
    };
    Subscription2.EMPTY = function() {
      var empty = new Subscription2();
      empty.closed = true;
      return empty;
    }();
    return Subscription2;
  }();
  var EMPTY_SUBSCRIPTION = Subscription.EMPTY;
  function isSubscription(value) {
    return value instanceof Subscription || value && "closed" in value && isFunction(value.remove) && isFunction(value.add) && isFunction(value.unsubscribe);
  }
  function execFinalizer(finalizer) {
    if (isFunction(finalizer)) {
      finalizer();
    } else {
      finalizer.unsubscribe();
    }
  }

  // ../../node_modules/rxjs/dist/esm5/internal/config.js
  var config = {
    onUnhandledError: null,
    onStoppedNotification: null,
    Promise: void 0,
    useDeprecatedSynchronousErrorHandling: false,
    useDeprecatedNextContext: false
  };

  // ../../node_modules/rxjs/dist/esm5/internal/scheduler/timeoutProvider.js
  var timeoutProvider = {
    setTimeout: function(handler, timeout) {
      var args = [];
      for (var _i = 2; _i < arguments.length; _i++) {
        args[_i - 2] = arguments[_i];
      }
      var delegate = timeoutProvider.delegate;
      if (delegate === null || delegate === void 0 ? void 0 : delegate.setTimeout) {
        return delegate.setTimeout.apply(delegate, __spreadArray([handler, timeout], __read(args)));
      }
      return setTimeout.apply(void 0, __spreadArray([handler, timeout], __read(args)));
    },
    clearTimeout: function(handle) {
      var delegate = timeoutProvider.delegate;
      return ((delegate === null || delegate === void 0 ? void 0 : delegate.clearTimeout) || clearTimeout)(handle);
    },
    delegate: void 0
  };

  // ../../node_modules/rxjs/dist/esm5/internal/util/reportUnhandledError.js
  function reportUnhandledError(err) {
    timeoutProvider.setTimeout(function() {
      var onUnhandledError = config.onUnhandledError;
      if (onUnhandledError) {
        onUnhandledError(err);
      } else {
        throw err;
      }
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/util/noop.js
  function noop() {
  }

  // ../../node_modules/rxjs/dist/esm5/internal/NotificationFactories.js
  var COMPLETE_NOTIFICATION = function() {
    return createNotification("C", void 0, void 0);
  }();
  function errorNotification(error) {
    return createNotification("E", void 0, error);
  }
  function nextNotification(value) {
    return createNotification("N", value, void 0);
  }
  function createNotification(kind, value, error) {
    return {
      kind,
      value,
      error
    };
  }

  // ../../node_modules/rxjs/dist/esm5/internal/util/errorContext.js
  var context = null;
  function errorContext(cb) {
    if (config.useDeprecatedSynchronousErrorHandling) {
      var isRoot = !context;
      if (isRoot) {
        context = { errorThrown: false, error: null };
      }
      cb();
      if (isRoot) {
        var _a = context, errorThrown = _a.errorThrown, error = _a.error;
        context = null;
        if (errorThrown) {
          throw error;
        }
      }
    } else {
      cb();
    }
  }
  function captureError(err) {
    if (config.useDeprecatedSynchronousErrorHandling && context) {
      context.errorThrown = true;
      context.error = err;
    }
  }

  // ../../node_modules/rxjs/dist/esm5/internal/Subscriber.js
  var Subscriber = function(_super) {
    __extends5(Subscriber2, _super);
    function Subscriber2(destination) {
      var _this = _super.call(this) || this;
      _this.isStopped = false;
      if (destination) {
        _this.destination = destination;
        if (isSubscription(destination)) {
          destination.add(_this);
        }
      } else {
        _this.destination = EMPTY_OBSERVER;
      }
      return _this;
    }
    Subscriber2.create = function(next, error, complete) {
      return new SafeSubscriber(next, error, complete);
    };
    Subscriber2.prototype.next = function(value) {
      if (this.isStopped) {
        handleStoppedNotification(nextNotification(value), this);
      } else {
        this._next(value);
      }
    };
    Subscriber2.prototype.error = function(err) {
      if (this.isStopped) {
        handleStoppedNotification(errorNotification(err), this);
      } else {
        this.isStopped = true;
        this._error(err);
      }
    };
    Subscriber2.prototype.complete = function() {
      if (this.isStopped) {
        handleStoppedNotification(COMPLETE_NOTIFICATION, this);
      } else {
        this.isStopped = true;
        this._complete();
      }
    };
    Subscriber2.prototype.unsubscribe = function() {
      if (!this.closed) {
        this.isStopped = true;
        _super.prototype.unsubscribe.call(this);
        this.destination = null;
      }
    };
    Subscriber2.prototype._next = function(value) {
      this.destination.next(value);
    };
    Subscriber2.prototype._error = function(err) {
      try {
        this.destination.error(err);
      } finally {
        this.unsubscribe();
      }
    };
    Subscriber2.prototype._complete = function() {
      try {
        this.destination.complete();
      } finally {
        this.unsubscribe();
      }
    };
    return Subscriber2;
  }(Subscription);
  var _bind = Function.prototype.bind;
  function bind(fn, thisArg) {
    return _bind.call(fn, thisArg);
  }
  var ConsumerObserver = function() {
    function ConsumerObserver2(partialObserver) {
      this.partialObserver = partialObserver;
    }
    ConsumerObserver2.prototype.next = function(value) {
      var partialObserver = this.partialObserver;
      if (partialObserver.next) {
        try {
          partialObserver.next(value);
        } catch (error) {
          handleUnhandledError(error);
        }
      }
    };
    ConsumerObserver2.prototype.error = function(err) {
      var partialObserver = this.partialObserver;
      if (partialObserver.error) {
        try {
          partialObserver.error(err);
        } catch (error) {
          handleUnhandledError(error);
        }
      } else {
        handleUnhandledError(err);
      }
    };
    ConsumerObserver2.prototype.complete = function() {
      var partialObserver = this.partialObserver;
      if (partialObserver.complete) {
        try {
          partialObserver.complete();
        } catch (error) {
          handleUnhandledError(error);
        }
      }
    };
    return ConsumerObserver2;
  }();
  var SafeSubscriber = function(_super) {
    __extends5(SafeSubscriber2, _super);
    function SafeSubscriber2(observerOrNext, error, complete) {
      var _this = _super.call(this) || this;
      var partialObserver;
      if (isFunction(observerOrNext) || !observerOrNext) {
        partialObserver = {
          next: observerOrNext !== null && observerOrNext !== void 0 ? observerOrNext : void 0,
          error: error !== null && error !== void 0 ? error : void 0,
          complete: complete !== null && complete !== void 0 ? complete : void 0
        };
      } else {
        var context_1;
        if (_this && config.useDeprecatedNextContext) {
          context_1 = Object.create(observerOrNext);
          context_1.unsubscribe = function() {
            return _this.unsubscribe();
          };
          partialObserver = {
            next: observerOrNext.next && bind(observerOrNext.next, context_1),
            error: observerOrNext.error && bind(observerOrNext.error, context_1),
            complete: observerOrNext.complete && bind(observerOrNext.complete, context_1)
          };
        } else {
          partialObserver = observerOrNext;
        }
      }
      _this.destination = new ConsumerObserver(partialObserver);
      return _this;
    }
    return SafeSubscriber2;
  }(Subscriber);
  function handleUnhandledError(error) {
    if (config.useDeprecatedSynchronousErrorHandling) {
      captureError(error);
    } else {
      reportUnhandledError(error);
    }
  }
  function defaultErrorHandler(err) {
    throw err;
  }
  function handleStoppedNotification(notification, subscriber) {
    var onStoppedNotification = config.onStoppedNotification;
    onStoppedNotification && timeoutProvider.setTimeout(function() {
      return onStoppedNotification(notification, subscriber);
    });
  }
  var EMPTY_OBSERVER = {
    closed: true,
    next: noop,
    error: defaultErrorHandler,
    complete: noop
  };

  // ../../node_modules/rxjs/dist/esm5/internal/symbol/observable.js
  var observable = function() {
    return typeof Symbol === "function" && Symbol.observable || "@@observable";
  }();

  // ../../node_modules/rxjs/dist/esm5/internal/util/identity.js
  function identity(x) {
    return x;
  }

  // ../../node_modules/rxjs/dist/esm5/internal/util/pipe.js
  function pipe() {
    var fns = [];
    for (var _i = 0; _i < arguments.length; _i++) {
      fns[_i] = arguments[_i];
    }
    return pipeFromArray(fns);
  }
  function pipeFromArray(fns) {
    if (fns.length === 0) {
      return identity;
    }
    if (fns.length === 1) {
      return fns[0];
    }
    return function piped(input) {
      return fns.reduce(function(prev, fn) {
        return fn(prev);
      }, input);
    };
  }

  // ../../node_modules/rxjs/dist/esm5/internal/Observable.js
  var Observable = function() {
    function Observable2(subscribe) {
      if (subscribe) {
        this._subscribe = subscribe;
      }
    }
    Observable2.prototype.lift = function(operator) {
      var observable2 = new Observable2();
      observable2.source = this;
      observable2.operator = operator;
      return observable2;
    };
    Observable2.prototype.subscribe = function(observerOrNext, error, complete) {
      var _this = this;
      var subscriber = isSubscriber(observerOrNext) ? observerOrNext : new SafeSubscriber(observerOrNext, error, complete);
      errorContext(function() {
        var _a = _this, operator = _a.operator, source = _a.source;
        subscriber.add(operator ? operator.call(subscriber, source) : source ? _this._subscribe(subscriber) : _this._trySubscribe(subscriber));
      });
      return subscriber;
    };
    Observable2.prototype._trySubscribe = function(sink) {
      try {
        return this._subscribe(sink);
      } catch (err) {
        sink.error(err);
      }
    };
    Observable2.prototype.forEach = function(next, promiseCtor) {
      var _this = this;
      promiseCtor = getPromiseCtor(promiseCtor);
      return new promiseCtor(function(resolve, reject) {
        var subscriber = new SafeSubscriber({
          next: function(value) {
            try {
              next(value);
            } catch (err) {
              reject(err);
              subscriber.unsubscribe();
            }
          },
          error: reject,
          complete: resolve
        });
        _this.subscribe(subscriber);
      });
    };
    Observable2.prototype._subscribe = function(subscriber) {
      var _a;
      return (_a = this.source) === null || _a === void 0 ? void 0 : _a.subscribe(subscriber);
    };
    Observable2.prototype[observable] = function() {
      return this;
    };
    Observable2.prototype.pipe = function() {
      var operations = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        operations[_i] = arguments[_i];
      }
      return pipeFromArray(operations)(this);
    };
    Observable2.prototype.toPromise = function(promiseCtor) {
      var _this = this;
      promiseCtor = getPromiseCtor(promiseCtor);
      return new promiseCtor(function(resolve, reject) {
        var value;
        _this.subscribe(function(x) {
          return value = x;
        }, function(err) {
          return reject(err);
        }, function() {
          return resolve(value);
        });
      });
    };
    Observable2.create = function(subscribe) {
      return new Observable2(subscribe);
    };
    return Observable2;
  }();
  function getPromiseCtor(promiseCtor) {
    var _a;
    return (_a = promiseCtor !== null && promiseCtor !== void 0 ? promiseCtor : config.Promise) !== null && _a !== void 0 ? _a : Promise;
  }
  function isObserver(value) {
    return value && isFunction(value.next) && isFunction(value.error) && isFunction(value.complete);
  }
  function isSubscriber(value) {
    return value && value instanceof Subscriber || isObserver(value) && isSubscription(value);
  }

  // ../../node_modules/rxjs/dist/esm5/internal/util/lift.js
  function hasLift(source) {
    return isFunction(source === null || source === void 0 ? void 0 : source.lift);
  }
  function operate(init) {
    return function(source) {
      if (hasLift(source)) {
        return source.lift(function(liftedSource) {
          try {
            return init(liftedSource, this);
          } catch (err) {
            this.error(err);
          }
        });
      }
      throw new TypeError("Unable to lift unknown Observable type");
    };
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/OperatorSubscriber.js
  function createOperatorSubscriber(destination, onNext, onComplete, onError, onFinalize) {
    return new OperatorSubscriber(destination, onNext, onComplete, onError, onFinalize);
  }
  var OperatorSubscriber = function(_super) {
    __extends5(OperatorSubscriber2, _super);
    function OperatorSubscriber2(destination, onNext, onComplete, onError, onFinalize, shouldUnsubscribe) {
      var _this = _super.call(this, destination) || this;
      _this.onFinalize = onFinalize;
      _this.shouldUnsubscribe = shouldUnsubscribe;
      _this._next = onNext ? function(value) {
        try {
          onNext(value);
        } catch (err) {
          destination.error(err);
        }
      } : _super.prototype._next;
      _this._error = onError ? function(err) {
        try {
          onError(err);
        } catch (err2) {
          destination.error(err2);
        } finally {
          this.unsubscribe();
        }
      } : _super.prototype._error;
      _this._complete = onComplete ? function() {
        try {
          onComplete();
        } catch (err) {
          destination.error(err);
        } finally {
          this.unsubscribe();
        }
      } : _super.prototype._complete;
      return _this;
    }
    OperatorSubscriber2.prototype.unsubscribe = function() {
      var _a;
      if (!this.shouldUnsubscribe || this.shouldUnsubscribe()) {
        var closed_1 = this.closed;
        _super.prototype.unsubscribe.call(this);
        !closed_1 && ((_a = this.onFinalize) === null || _a === void 0 ? void 0 : _a.call(this));
      }
    };
    return OperatorSubscriber2;
  }(Subscriber);

  // ../../node_modules/rxjs/dist/esm5/internal/util/ObjectUnsubscribedError.js
  var ObjectUnsubscribedError = createErrorClass(function(_super) {
    return function ObjectUnsubscribedErrorImpl() {
      _super(this);
      this.name = "ObjectUnsubscribedError";
      this.message = "object unsubscribed";
    };
  });

  // ../../node_modules/rxjs/dist/esm5/internal/Subject.js
  var Subject = function(_super) {
    __extends5(Subject2, _super);
    function Subject2() {
      var _this = _super.call(this) || this;
      _this.closed = false;
      _this.currentObservers = null;
      _this.observers = [];
      _this.isStopped = false;
      _this.hasError = false;
      _this.thrownError = null;
      return _this;
    }
    Subject2.prototype.lift = function(operator) {
      var subject = new AnonymousSubject(this, this);
      subject.operator = operator;
      return subject;
    };
    Subject2.prototype._throwIfClosed = function() {
      if (this.closed) {
        throw new ObjectUnsubscribedError();
      }
    };
    Subject2.prototype.next = function(value) {
      var _this = this;
      errorContext(function() {
        var e_1, _a;
        _this._throwIfClosed();
        if (!_this.isStopped) {
          if (!_this.currentObservers) {
            _this.currentObservers = Array.from(_this.observers);
          }
          try {
            for (var _b = __values(_this.currentObservers), _c = _b.next(); !_c.done; _c = _b.next()) {
              var observer = _c.value;
              observer.next(value);
            }
          } catch (e_1_1) {
            e_1 = { error: e_1_1 };
          } finally {
            try {
              if (_c && !_c.done && (_a = _b.return))
                _a.call(_b);
            } finally {
              if (e_1)
                throw e_1.error;
            }
          }
        }
      });
    };
    Subject2.prototype.error = function(err) {
      var _this = this;
      errorContext(function() {
        _this._throwIfClosed();
        if (!_this.isStopped) {
          _this.hasError = _this.isStopped = true;
          _this.thrownError = err;
          var observers = _this.observers;
          while (observers.length) {
            observers.shift().error(err);
          }
        }
      });
    };
    Subject2.prototype.complete = function() {
      var _this = this;
      errorContext(function() {
        _this._throwIfClosed();
        if (!_this.isStopped) {
          _this.isStopped = true;
          var observers = _this.observers;
          while (observers.length) {
            observers.shift().complete();
          }
        }
      });
    };
    Subject2.prototype.unsubscribe = function() {
      this.isStopped = this.closed = true;
      this.observers = this.currentObservers = null;
    };
    Object.defineProperty(Subject2.prototype, "observed", {
      get: function() {
        var _a;
        return ((_a = this.observers) === null || _a === void 0 ? void 0 : _a.length) > 0;
      },
      enumerable: false,
      configurable: true
    });
    Subject2.prototype._trySubscribe = function(subscriber) {
      this._throwIfClosed();
      return _super.prototype._trySubscribe.call(this, subscriber);
    };
    Subject2.prototype._subscribe = function(subscriber) {
      this._throwIfClosed();
      this._checkFinalizedStatuses(subscriber);
      return this._innerSubscribe(subscriber);
    };
    Subject2.prototype._innerSubscribe = function(subscriber) {
      var _this = this;
      var _a = this, hasError = _a.hasError, isStopped = _a.isStopped, observers = _a.observers;
      if (hasError || isStopped) {
        return EMPTY_SUBSCRIPTION;
      }
      this.currentObservers = null;
      observers.push(subscriber);
      return new Subscription(function() {
        _this.currentObservers = null;
        arrRemove(observers, subscriber);
      });
    };
    Subject2.prototype._checkFinalizedStatuses = function(subscriber) {
      var _a = this, hasError = _a.hasError, thrownError = _a.thrownError, isStopped = _a.isStopped;
      if (hasError) {
        subscriber.error(thrownError);
      } else if (isStopped) {
        subscriber.complete();
      }
    };
    Subject2.prototype.asObservable = function() {
      var observable2 = new Observable();
      observable2.source = this;
      return observable2;
    };
    Subject2.create = function(destination, source) {
      return new AnonymousSubject(destination, source);
    };
    return Subject2;
  }(Observable);
  var AnonymousSubject = function(_super) {
    __extends5(AnonymousSubject2, _super);
    function AnonymousSubject2(destination, source) {
      var _this = _super.call(this) || this;
      _this.destination = destination;
      _this.source = source;
      return _this;
    }
    AnonymousSubject2.prototype.next = function(value) {
      var _a, _b;
      (_b = (_a = this.destination) === null || _a === void 0 ? void 0 : _a.next) === null || _b === void 0 ? void 0 : _b.call(_a, value);
    };
    AnonymousSubject2.prototype.error = function(err) {
      var _a, _b;
      (_b = (_a = this.destination) === null || _a === void 0 ? void 0 : _a.error) === null || _b === void 0 ? void 0 : _b.call(_a, err);
    };
    AnonymousSubject2.prototype.complete = function() {
      var _a, _b;
      (_b = (_a = this.destination) === null || _a === void 0 ? void 0 : _a.complete) === null || _b === void 0 ? void 0 : _b.call(_a);
    };
    AnonymousSubject2.prototype._subscribe = function(subscriber) {
      var _a, _b;
      return (_b = (_a = this.source) === null || _a === void 0 ? void 0 : _a.subscribe(subscriber)) !== null && _b !== void 0 ? _b : EMPTY_SUBSCRIPTION;
    };
    return AnonymousSubject2;
  }(Subject);

  // ../../node_modules/rxjs/dist/esm5/internal/scheduler/dateTimestampProvider.js
  var dateTimestampProvider = {
    now: function() {
      return (dateTimestampProvider.delegate || Date).now();
    },
    delegate: void 0
  };

  // ../../node_modules/rxjs/dist/esm5/internal/ReplaySubject.js
  var ReplaySubject = function(_super) {
    __extends5(ReplaySubject2, _super);
    function ReplaySubject2(_bufferSize, _windowTime, _timestampProvider) {
      if (_bufferSize === void 0) {
        _bufferSize = Infinity;
      }
      if (_windowTime === void 0) {
        _windowTime = Infinity;
      }
      if (_timestampProvider === void 0) {
        _timestampProvider = dateTimestampProvider;
      }
      var _this = _super.call(this) || this;
      _this._bufferSize = _bufferSize;
      _this._windowTime = _windowTime;
      _this._timestampProvider = _timestampProvider;
      _this._buffer = [];
      _this._infiniteTimeWindow = true;
      _this._infiniteTimeWindow = _windowTime === Infinity;
      _this._bufferSize = Math.max(1, _bufferSize);
      _this._windowTime = Math.max(1, _windowTime);
      return _this;
    }
    ReplaySubject2.prototype.next = function(value) {
      var _a = this, isStopped = _a.isStopped, _buffer = _a._buffer, _infiniteTimeWindow = _a._infiniteTimeWindow, _timestampProvider = _a._timestampProvider, _windowTime = _a._windowTime;
      if (!isStopped) {
        _buffer.push(value);
        !_infiniteTimeWindow && _buffer.push(_timestampProvider.now() + _windowTime);
      }
      this._trimBuffer();
      _super.prototype.next.call(this, value);
    };
    ReplaySubject2.prototype._subscribe = function(subscriber) {
      this._throwIfClosed();
      this._trimBuffer();
      var subscription = this._innerSubscribe(subscriber);
      var _a = this, _infiniteTimeWindow = _a._infiniteTimeWindow, _buffer = _a._buffer;
      var copy = _buffer.slice();
      for (var i = 0; i < copy.length && !subscriber.closed; i += _infiniteTimeWindow ? 1 : 2) {
        subscriber.next(copy[i]);
      }
      this._checkFinalizedStatuses(subscriber);
      return subscription;
    };
    ReplaySubject2.prototype._trimBuffer = function() {
      var _a = this, _bufferSize = _a._bufferSize, _timestampProvider = _a._timestampProvider, _buffer = _a._buffer, _infiniteTimeWindow = _a._infiniteTimeWindow;
      var adjustedBufferSize = (_infiniteTimeWindow ? 1 : 2) * _bufferSize;
      _bufferSize < Infinity && adjustedBufferSize < _buffer.length && _buffer.splice(0, _buffer.length - adjustedBufferSize);
      if (!_infiniteTimeWindow) {
        var now = _timestampProvider.now();
        var last3 = 0;
        for (var i = 1; i < _buffer.length && _buffer[i] <= now; i += 2) {
          last3 = i;
        }
        last3 && _buffer.splice(0, last3 + 1);
      }
    };
    return ReplaySubject2;
  }(Subject);

  // ../../node_modules/rxjs/dist/esm5/internal/scheduler/Action.js
  var Action = function(_super) {
    __extends5(Action2, _super);
    function Action2(scheduler, work) {
      return _super.call(this) || this;
    }
    Action2.prototype.schedule = function(state, delay2) {
      if (delay2 === void 0) {
        delay2 = 0;
      }
      return this;
    };
    return Action2;
  }(Subscription);

  // ../../node_modules/rxjs/dist/esm5/internal/scheduler/intervalProvider.js
  var intervalProvider = {
    setInterval: function(handler, timeout) {
      var args = [];
      for (var _i = 2; _i < arguments.length; _i++) {
        args[_i - 2] = arguments[_i];
      }
      var delegate = intervalProvider.delegate;
      if (delegate === null || delegate === void 0 ? void 0 : delegate.setInterval) {
        return delegate.setInterval.apply(delegate, __spreadArray([handler, timeout], __read(args)));
      }
      return setInterval.apply(void 0, __spreadArray([handler, timeout], __read(args)));
    },
    clearInterval: function(handle) {
      var delegate = intervalProvider.delegate;
      return ((delegate === null || delegate === void 0 ? void 0 : delegate.clearInterval) || clearInterval)(handle);
    },
    delegate: void 0
  };

  // ../../node_modules/rxjs/dist/esm5/internal/scheduler/AsyncAction.js
  var AsyncAction = function(_super) {
    __extends5(AsyncAction2, _super);
    function AsyncAction2(scheduler, work) {
      var _this = _super.call(this, scheduler, work) || this;
      _this.scheduler = scheduler;
      _this.work = work;
      _this.pending = false;
      return _this;
    }
    AsyncAction2.prototype.schedule = function(state, delay2) {
      var _a;
      if (delay2 === void 0) {
        delay2 = 0;
      }
      if (this.closed) {
        return this;
      }
      this.state = state;
      var id = this.id;
      var scheduler = this.scheduler;
      if (id != null) {
        this.id = this.recycleAsyncId(scheduler, id, delay2);
      }
      this.pending = true;
      this.delay = delay2;
      this.id = (_a = this.id) !== null && _a !== void 0 ? _a : this.requestAsyncId(scheduler, this.id, delay2);
      return this;
    };
    AsyncAction2.prototype.requestAsyncId = function(scheduler, _id, delay2) {
      if (delay2 === void 0) {
        delay2 = 0;
      }
      return intervalProvider.setInterval(scheduler.flush.bind(scheduler, this), delay2);
    };
    AsyncAction2.prototype.recycleAsyncId = function(_scheduler, id, delay2) {
      if (delay2 === void 0) {
        delay2 = 0;
      }
      if (delay2 != null && this.delay === delay2 && this.pending === false) {
        return id;
      }
      if (id != null) {
        intervalProvider.clearInterval(id);
      }
      return void 0;
    };
    AsyncAction2.prototype.execute = function(state, delay2) {
      if (this.closed) {
        return new Error("executing a cancelled action");
      }
      this.pending = false;
      var error = this._execute(state, delay2);
      if (error) {
        return error;
      } else if (this.pending === false && this.id != null) {
        this.id = this.recycleAsyncId(this.scheduler, this.id, null);
      }
    };
    AsyncAction2.prototype._execute = function(state, _delay) {
      var errored = false;
      var errorValue;
      try {
        this.work(state);
      } catch (e) {
        errored = true;
        errorValue = e ? e : new Error("Scheduled action threw falsy error");
      }
      if (errored) {
        this.unsubscribe();
        return errorValue;
      }
    };
    AsyncAction2.prototype.unsubscribe = function() {
      if (!this.closed) {
        var _a = this, id = _a.id, scheduler = _a.scheduler;
        var actions = scheduler.actions;
        this.work = this.state = this.scheduler = null;
        this.pending = false;
        arrRemove(actions, this);
        if (id != null) {
          this.id = this.recycleAsyncId(scheduler, id, null);
        }
        this.delay = null;
        _super.prototype.unsubscribe.call(this);
      }
    };
    return AsyncAction2;
  }(Action);

  // ../../node_modules/rxjs/dist/esm5/internal/Scheduler.js
  var Scheduler = function() {
    function Scheduler2(schedulerActionCtor, now) {
      if (now === void 0) {
        now = Scheduler2.now;
      }
      this.schedulerActionCtor = schedulerActionCtor;
      this.now = now;
    }
    Scheduler2.prototype.schedule = function(work, delay2, state) {
      if (delay2 === void 0) {
        delay2 = 0;
      }
      return new this.schedulerActionCtor(this, work).schedule(state, delay2);
    };
    Scheduler2.now = dateTimestampProvider.now;
    return Scheduler2;
  }();

  // ../../node_modules/rxjs/dist/esm5/internal/scheduler/AsyncScheduler.js
  var AsyncScheduler = function(_super) {
    __extends5(AsyncScheduler2, _super);
    function AsyncScheduler2(SchedulerAction, now) {
      if (now === void 0) {
        now = Scheduler.now;
      }
      var _this = _super.call(this, SchedulerAction, now) || this;
      _this.actions = [];
      _this._active = false;
      return _this;
    }
    AsyncScheduler2.prototype.flush = function(action) {
      var actions = this.actions;
      if (this._active) {
        actions.push(action);
        return;
      }
      var error;
      this._active = true;
      do {
        if (error = action.execute(action.state, action.delay)) {
          break;
        }
      } while (action = actions.shift());
      this._active = false;
      if (error) {
        while (action = actions.shift()) {
          action.unsubscribe();
        }
        throw error;
      }
    };
    return AsyncScheduler2;
  }(Scheduler);

  // ../../node_modules/rxjs/dist/esm5/internal/scheduler/async.js
  var asyncScheduler = new AsyncScheduler(AsyncAction);
  var async = asyncScheduler;

  // ../../node_modules/rxjs/dist/esm5/internal/observable/empty.js
  var EMPTY = new Observable(function(subscriber) {
    return subscriber.complete();
  });

  // ../../node_modules/rxjs/dist/esm5/internal/util/isScheduler.js
  function isScheduler(value) {
    return value && isFunction(value.schedule);
  }

  // ../../node_modules/rxjs/dist/esm5/internal/util/args.js
  function last(arr) {
    return arr[arr.length - 1];
  }
  function popResultSelector(args) {
    return isFunction(last(args)) ? args.pop() : void 0;
  }
  function popScheduler(args) {
    return isScheduler(last(args)) ? args.pop() : void 0;
  }
  function popNumber(args, defaultValue) {
    return typeof last(args) === "number" ? args.pop() : defaultValue;
  }

  // ../../node_modules/rxjs/dist/esm5/internal/util/isArrayLike.js
  var isArrayLike = function(x) {
    return x && typeof x.length === "number" && typeof x !== "function";
  };

  // ../../node_modules/rxjs/dist/esm5/internal/util/isPromise.js
  function isPromise(value) {
    return isFunction(value === null || value === void 0 ? void 0 : value.then);
  }

  // ../../node_modules/rxjs/dist/esm5/internal/util/isInteropObservable.js
  function isInteropObservable(input) {
    return isFunction(input[observable]);
  }

  // ../../node_modules/rxjs/dist/esm5/internal/util/isAsyncIterable.js
  function isAsyncIterable(obj) {
    return Symbol.asyncIterator && isFunction(obj === null || obj === void 0 ? void 0 : obj[Symbol.asyncIterator]);
  }

  // ../../node_modules/rxjs/dist/esm5/internal/util/throwUnobservableError.js
  function createInvalidObservableTypeError(input) {
    return new TypeError("You provided " + (input !== null && typeof input === "object" ? "an invalid object" : "'" + input + "'") + " where a stream was expected. You can provide an Observable, Promise, ReadableStream, Array, AsyncIterable, or Iterable.");
  }

  // ../../node_modules/rxjs/dist/esm5/internal/symbol/iterator.js
  function getSymbolIterator() {
    if (typeof Symbol !== "function" || !Symbol.iterator) {
      return "@@iterator";
    }
    return Symbol.iterator;
  }
  var iterator = getSymbolIterator();

  // ../../node_modules/rxjs/dist/esm5/internal/util/isIterable.js
  function isIterable(input) {
    return isFunction(input === null || input === void 0 ? void 0 : input[iterator]);
  }

  // ../../node_modules/rxjs/dist/esm5/internal/util/isReadableStreamLike.js
  function readableStreamLikeToAsyncGenerator(readableStream) {
    return __asyncGenerator(this, arguments, function readableStreamLikeToAsyncGenerator_1() {
      var reader, _a, value, done;
      return __generator7(this, function(_b) {
        switch (_b.label) {
          case 0:
            reader = readableStream.getReader();
            _b.label = 1;
          case 1:
            _b.trys.push([1, , 9, 10]);
            _b.label = 2;
          case 2:
            if (false)
              return [3, 8];
            return [4, __await(reader.read())];
          case 3:
            _a = _b.sent(), value = _a.value, done = _a.done;
            if (!done)
              return [3, 5];
            return [4, __await(void 0)];
          case 4:
            return [2, _b.sent()];
          case 5:
            return [4, __await(value)];
          case 6:
            return [4, _b.sent()];
          case 7:
            _b.sent();
            return [3, 2];
          case 8:
            return [3, 10];
          case 9:
            reader.releaseLock();
            return [7];
          case 10:
            return [2];
        }
      });
    });
  }
  function isReadableStreamLike(obj) {
    return isFunction(obj === null || obj === void 0 ? void 0 : obj.getReader);
  }

  // ../../node_modules/rxjs/dist/esm5/internal/observable/innerFrom.js
  function innerFrom(input) {
    if (input instanceof Observable) {
      return input;
    }
    if (input != null) {
      if (isInteropObservable(input)) {
        return fromInteropObservable(input);
      }
      if (isArrayLike(input)) {
        return fromArrayLike(input);
      }
      if (isPromise(input)) {
        return fromPromise(input);
      }
      if (isAsyncIterable(input)) {
        return fromAsyncIterable(input);
      }
      if (isIterable(input)) {
        return fromIterable(input);
      }
      if (isReadableStreamLike(input)) {
        return fromReadableStreamLike(input);
      }
    }
    throw createInvalidObservableTypeError(input);
  }
  function fromInteropObservable(obj) {
    return new Observable(function(subscriber) {
      var obs = obj[observable]();
      if (isFunction(obs.subscribe)) {
        return obs.subscribe(subscriber);
      }
      throw new TypeError("Provided object does not correctly implement Symbol.observable");
    });
  }
  function fromArrayLike(array) {
    return new Observable(function(subscriber) {
      for (var i = 0; i < array.length && !subscriber.closed; i++) {
        subscriber.next(array[i]);
      }
      subscriber.complete();
    });
  }
  function fromPromise(promise) {
    return new Observable(function(subscriber) {
      promise.then(function(value) {
        if (!subscriber.closed) {
          subscriber.next(value);
          subscriber.complete();
        }
      }, function(err) {
        return subscriber.error(err);
      }).then(null, reportUnhandledError);
    });
  }
  function fromIterable(iterable) {
    return new Observable(function(subscriber) {
      var e_1, _a;
      try {
        for (var iterable_1 = __values(iterable), iterable_1_1 = iterable_1.next(); !iterable_1_1.done; iterable_1_1 = iterable_1.next()) {
          var value = iterable_1_1.value;
          subscriber.next(value);
          if (subscriber.closed) {
            return;
          }
        }
      } catch (e_1_1) {
        e_1 = { error: e_1_1 };
      } finally {
        try {
          if (iterable_1_1 && !iterable_1_1.done && (_a = iterable_1.return))
            _a.call(iterable_1);
        } finally {
          if (e_1)
            throw e_1.error;
        }
      }
      subscriber.complete();
    });
  }
  function fromAsyncIterable(asyncIterable) {
    return new Observable(function(subscriber) {
      process(asyncIterable, subscriber).catch(function(err) {
        return subscriber.error(err);
      });
    });
  }
  function fromReadableStreamLike(readableStream) {
    return fromAsyncIterable(readableStreamLikeToAsyncGenerator(readableStream));
  }
  function process(asyncIterable, subscriber) {
    var asyncIterable_1, asyncIterable_1_1;
    var e_2, _a;
    return __awaiter7(this, void 0, void 0, function() {
      var value, e_2_1;
      return __generator7(this, function(_b) {
        switch (_b.label) {
          case 0:
            _b.trys.push([0, 5, 6, 11]);
            asyncIterable_1 = __asyncValues(asyncIterable);
            _b.label = 1;
          case 1:
            return [4, asyncIterable_1.next()];
          case 2:
            if (!(asyncIterable_1_1 = _b.sent(), !asyncIterable_1_1.done))
              return [3, 4];
            value = asyncIterable_1_1.value;
            subscriber.next(value);
            if (subscriber.closed) {
              return [2];
            }
            _b.label = 3;
          case 3:
            return [3, 1];
          case 4:
            return [3, 11];
          case 5:
            e_2_1 = _b.sent();
            e_2 = { error: e_2_1 };
            return [3, 11];
          case 6:
            _b.trys.push([6, , 9, 10]);
            if (!(asyncIterable_1_1 && !asyncIterable_1_1.done && (_a = asyncIterable_1.return)))
              return [3, 8];
            return [4, _a.call(asyncIterable_1)];
          case 7:
            _b.sent();
            _b.label = 8;
          case 8:
            return [3, 10];
          case 9:
            if (e_2)
              throw e_2.error;
            return [7];
          case 10:
            return [7];
          case 11:
            subscriber.complete();
            return [2];
        }
      });
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/util/executeSchedule.js
  function executeSchedule(parentSubscription, scheduler, work, delay2, repeat) {
    if (delay2 === void 0) {
      delay2 = 0;
    }
    if (repeat === void 0) {
      repeat = false;
    }
    var scheduleSubscription = scheduler.schedule(function() {
      work();
      if (repeat) {
        parentSubscription.add(this.schedule(null, delay2));
      } else {
        this.unsubscribe();
      }
    }, delay2);
    parentSubscription.add(scheduleSubscription);
    if (!repeat) {
      return scheduleSubscription;
    }
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/observeOn.js
  function observeOn(scheduler, delay2) {
    if (delay2 === void 0) {
      delay2 = 0;
    }
    return operate(function(source, subscriber) {
      source.subscribe(createOperatorSubscriber(subscriber, function(value) {
        return executeSchedule(subscriber, scheduler, function() {
          return subscriber.next(value);
        }, delay2);
      }, function() {
        return executeSchedule(subscriber, scheduler, function() {
          return subscriber.complete();
        }, delay2);
      }, function(err) {
        return executeSchedule(subscriber, scheduler, function() {
          return subscriber.error(err);
        }, delay2);
      }));
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/subscribeOn.js
  function subscribeOn(scheduler, delay2) {
    if (delay2 === void 0) {
      delay2 = 0;
    }
    return operate(function(source, subscriber) {
      subscriber.add(scheduler.schedule(function() {
        return source.subscribe(subscriber);
      }, delay2));
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/scheduled/scheduleObservable.js
  function scheduleObservable(input, scheduler) {
    return innerFrom(input).pipe(subscribeOn(scheduler), observeOn(scheduler));
  }

  // ../../node_modules/rxjs/dist/esm5/internal/scheduled/schedulePromise.js
  function schedulePromise(input, scheduler) {
    return innerFrom(input).pipe(subscribeOn(scheduler), observeOn(scheduler));
  }

  // ../../node_modules/rxjs/dist/esm5/internal/scheduled/scheduleArray.js
  function scheduleArray(input, scheduler) {
    return new Observable(function(subscriber) {
      var i = 0;
      return scheduler.schedule(function() {
        if (i === input.length) {
          subscriber.complete();
        } else {
          subscriber.next(input[i++]);
          if (!subscriber.closed) {
            this.schedule();
          }
        }
      });
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/scheduled/scheduleIterable.js
  function scheduleIterable(input, scheduler) {
    return new Observable(function(subscriber) {
      var iterator2;
      executeSchedule(subscriber, scheduler, function() {
        iterator2 = input[iterator]();
        executeSchedule(subscriber, scheduler, function() {
          var _a;
          var value;
          var done;
          try {
            _a = iterator2.next(), value = _a.value, done = _a.done;
          } catch (err) {
            subscriber.error(err);
            return;
          }
          if (done) {
            subscriber.complete();
          } else {
            subscriber.next(value);
          }
        }, 0, true);
      });
      return function() {
        return isFunction(iterator2 === null || iterator2 === void 0 ? void 0 : iterator2.return) && iterator2.return();
      };
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/scheduled/scheduleAsyncIterable.js
  function scheduleAsyncIterable(input, scheduler) {
    if (!input) {
      throw new Error("Iterable cannot be null");
    }
    return new Observable(function(subscriber) {
      executeSchedule(subscriber, scheduler, function() {
        var iterator2 = input[Symbol.asyncIterator]();
        executeSchedule(subscriber, scheduler, function() {
          iterator2.next().then(function(result) {
            if (result.done) {
              subscriber.complete();
            } else {
              subscriber.next(result.value);
            }
          });
        }, 0, true);
      });
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/scheduled/scheduleReadableStreamLike.js
  function scheduleReadableStreamLike(input, scheduler) {
    return scheduleAsyncIterable(readableStreamLikeToAsyncGenerator(input), scheduler);
  }

  // ../../node_modules/rxjs/dist/esm5/internal/scheduled/scheduled.js
  function scheduled(input, scheduler) {
    if (input != null) {
      if (isInteropObservable(input)) {
        return scheduleObservable(input, scheduler);
      }
      if (isArrayLike(input)) {
        return scheduleArray(input, scheduler);
      }
      if (isPromise(input)) {
        return schedulePromise(input, scheduler);
      }
      if (isAsyncIterable(input)) {
        return scheduleAsyncIterable(input, scheduler);
      }
      if (isIterable(input)) {
        return scheduleIterable(input, scheduler);
      }
      if (isReadableStreamLike(input)) {
        return scheduleReadableStreamLike(input, scheduler);
      }
    }
    throw createInvalidObservableTypeError(input);
  }

  // ../../node_modules/rxjs/dist/esm5/internal/observable/from.js
  function from(input, scheduler) {
    return scheduler ? scheduled(input, scheduler) : innerFrom(input);
  }

  // ../../node_modules/rxjs/dist/esm5/internal/observable/of.js
  function of() {
    var args = [];
    for (var _i = 0; _i < arguments.length; _i++) {
      args[_i] = arguments[_i];
    }
    var scheduler = popScheduler(args);
    return from(args, scheduler);
  }

  // ../../node_modules/rxjs/dist/esm5/internal/observable/throwError.js
  function throwError(errorOrErrorFactory, scheduler) {
    var errorFactory = isFunction(errorOrErrorFactory) ? errorOrErrorFactory : function() {
      return errorOrErrorFactory;
    };
    var init = function(subscriber) {
      return subscriber.error(errorFactory());
    };
    return new Observable(scheduler ? function(subscriber) {
      return scheduler.schedule(init, 0, subscriber);
    } : init);
  }

  // ../../node_modules/rxjs/dist/esm5/internal/util/EmptyError.js
  var EmptyError = createErrorClass(function(_super) {
    return function EmptyErrorImpl() {
      _super(this);
      this.name = "EmptyError";
      this.message = "no elements in sequence";
    };
  });

  // ../../node_modules/rxjs/dist/esm5/internal/util/isDate.js
  function isValidDate(value) {
    return value instanceof Date && !isNaN(value);
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/map.js
  function map(project, thisArg) {
    return operate(function(source, subscriber) {
      var index = 0;
      source.subscribe(createOperatorSubscriber(subscriber, function(value) {
        subscriber.next(project.call(thisArg, value, index++));
      }));
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/util/mapOneOrManyArgs.js
  var isArray = Array.isArray;
  function callOrApply(fn, args) {
    return isArray(args) ? fn.apply(void 0, __spreadArray([], __read(args))) : fn(args);
  }
  function mapOneOrManyArgs(fn) {
    return map(function(args) {
      return callOrApply(fn, args);
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/util/argsArgArrayOrObject.js
  var isArray2 = Array.isArray;
  var getPrototypeOf = Object.getPrototypeOf;
  var objectProto = Object.prototype;
  var getKeys = Object.keys;
  function argsArgArrayOrObject(args) {
    if (args.length === 1) {
      var first_1 = args[0];
      if (isArray2(first_1)) {
        return { args: first_1, keys: null };
      }
      if (isPOJO(first_1)) {
        var keys = getKeys(first_1);
        return {
          args: keys.map(function(key) {
            return first_1[key];
          }),
          keys
        };
      }
    }
    return { args, keys: null };
  }
  function isPOJO(obj) {
    return obj && typeof obj === "object" && getPrototypeOf(obj) === objectProto;
  }

  // ../../node_modules/rxjs/dist/esm5/internal/util/createObject.js
  function createObject(keys, values) {
    return keys.reduce(function(result, key, i) {
      return result[key] = values[i], result;
    }, {});
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/mergeInternals.js
  function mergeInternals(source, subscriber, project, concurrent, onBeforeNext, expand, innerSubScheduler, additionalFinalizer) {
    var buffer = [];
    var active = 0;
    var index = 0;
    var isComplete = false;
    var checkComplete = function() {
      if (isComplete && !buffer.length && !active) {
        subscriber.complete();
      }
    };
    var outerNext = function(value) {
      return active < concurrent ? doInnerSub(value) : buffer.push(value);
    };
    var doInnerSub = function(value) {
      expand && subscriber.next(value);
      active++;
      var innerComplete = false;
      innerFrom(project(value, index++)).subscribe(createOperatorSubscriber(subscriber, function(innerValue) {
        onBeforeNext === null || onBeforeNext === void 0 ? void 0 : onBeforeNext(innerValue);
        if (expand) {
          outerNext(innerValue);
        } else {
          subscriber.next(innerValue);
        }
      }, function() {
        innerComplete = true;
      }, void 0, function() {
        if (innerComplete) {
          try {
            active--;
            var _loop_1 = function() {
              var bufferedValue = buffer.shift();
              if (innerSubScheduler) {
                executeSchedule(subscriber, innerSubScheduler, function() {
                  return doInnerSub(bufferedValue);
                });
              } else {
                doInnerSub(bufferedValue);
              }
            };
            while (buffer.length && active < concurrent) {
              _loop_1();
            }
            checkComplete();
          } catch (err) {
            subscriber.error(err);
          }
        }
      }));
    };
    source.subscribe(createOperatorSubscriber(subscriber, outerNext, function() {
      isComplete = true;
      checkComplete();
    }));
    return function() {
      additionalFinalizer === null || additionalFinalizer === void 0 ? void 0 : additionalFinalizer();
    };
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/mergeMap.js
  function mergeMap(project, resultSelector, concurrent) {
    if (concurrent === void 0) {
      concurrent = Infinity;
    }
    if (isFunction(resultSelector)) {
      return mergeMap(function(a, i) {
        return map(function(b, ii) {
          return resultSelector(a, b, i, ii);
        })(innerFrom(project(a, i)));
      }, concurrent);
    } else if (typeof resultSelector === "number") {
      concurrent = resultSelector;
    }
    return operate(function(source, subscriber) {
      return mergeInternals(source, subscriber, project, concurrent);
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/mergeAll.js
  function mergeAll(concurrent) {
    if (concurrent === void 0) {
      concurrent = Infinity;
    }
    return mergeMap(identity, concurrent);
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/concatAll.js
  function concatAll() {
    return mergeAll(1);
  }

  // ../../node_modules/rxjs/dist/esm5/internal/observable/concat.js
  function concat() {
    var args = [];
    for (var _i = 0; _i < arguments.length; _i++) {
      args[_i] = arguments[_i];
    }
    return concatAll()(from(args, popScheduler(args)));
  }

  // ../../node_modules/rxjs/dist/esm5/internal/observable/forkJoin.js
  function forkJoin() {
    var args = [];
    for (var _i = 0; _i < arguments.length; _i++) {
      args[_i] = arguments[_i];
    }
    var resultSelector = popResultSelector(args);
    var _a = argsArgArrayOrObject(args), sources = _a.args, keys = _a.keys;
    var result = new Observable(function(subscriber) {
      var length = sources.length;
      if (!length) {
        subscriber.complete();
        return;
      }
      var values = new Array(length);
      var remainingCompletions = length;
      var remainingEmissions = length;
      var _loop_1 = function(sourceIndex2) {
        var hasValue = false;
        innerFrom(sources[sourceIndex2]).subscribe(createOperatorSubscriber(subscriber, function(value) {
          if (!hasValue) {
            hasValue = true;
            remainingEmissions--;
          }
          values[sourceIndex2] = value;
        }, function() {
          return remainingCompletions--;
        }, void 0, function() {
          if (!remainingCompletions || !hasValue) {
            if (!remainingEmissions) {
              subscriber.next(keys ? createObject(keys, values) : values);
            }
            subscriber.complete();
          }
        }));
      };
      for (var sourceIndex = 0; sourceIndex < length; sourceIndex++) {
        _loop_1(sourceIndex);
      }
    });
    return resultSelector ? result.pipe(mapOneOrManyArgs(resultSelector)) : result;
  }

  // ../../node_modules/rxjs/dist/esm5/internal/observable/fromEvent.js
  var nodeEventEmitterMethods = ["addListener", "removeListener"];
  var eventTargetMethods = ["addEventListener", "removeEventListener"];
  var jqueryMethods = ["on", "off"];
  function fromEvent(target, eventName, options, resultSelector) {
    if (isFunction(options)) {
      resultSelector = options;
      options = void 0;
    }
    if (resultSelector) {
      return fromEvent(target, eventName, options).pipe(mapOneOrManyArgs(resultSelector));
    }
    var _a = __read(isEventTarget(target) ? eventTargetMethods.map(function(methodName) {
      return function(handler) {
        return target[methodName](eventName, handler, options);
      };
    }) : isNodeStyleEventEmitter(target) ? nodeEventEmitterMethods.map(toCommonHandlerRegistry(target, eventName)) : isJQueryStyleEventEmitter(target) ? jqueryMethods.map(toCommonHandlerRegistry(target, eventName)) : [], 2), add = _a[0], remove = _a[1];
    if (!add) {
      if (isArrayLike(target)) {
        return mergeMap(function(subTarget) {
          return fromEvent(subTarget, eventName, options);
        })(innerFrom(target));
      }
    }
    if (!add) {
      throw new TypeError("Invalid event target");
    }
    return new Observable(function(subscriber) {
      var handler = function() {
        var args = [];
        for (var _i = 0; _i < arguments.length; _i++) {
          args[_i] = arguments[_i];
        }
        return subscriber.next(1 < args.length ? args : args[0]);
      };
      add(handler);
      return function() {
        return remove(handler);
      };
    });
  }
  function toCommonHandlerRegistry(target, eventName) {
    return function(methodName) {
      return function(handler) {
        return target[methodName](eventName, handler);
      };
    };
  }
  function isNodeStyleEventEmitter(target) {
    return isFunction(target.addListener) && isFunction(target.removeListener);
  }
  function isJQueryStyleEventEmitter(target) {
    return isFunction(target.on) && isFunction(target.off);
  }
  function isEventTarget(target) {
    return isFunction(target.addEventListener) && isFunction(target.removeEventListener);
  }

  // ../../node_modules/rxjs/dist/esm5/internal/observable/timer.js
  function timer(dueTime, intervalOrScheduler, scheduler) {
    if (dueTime === void 0) {
      dueTime = 0;
    }
    if (scheduler === void 0) {
      scheduler = async;
    }
    var intervalDuration = -1;
    if (intervalOrScheduler != null) {
      if (isScheduler(intervalOrScheduler)) {
        scheduler = intervalOrScheduler;
      } else {
        intervalDuration = intervalOrScheduler;
      }
    }
    return new Observable(function(subscriber) {
      var due = isValidDate(dueTime) ? +dueTime - scheduler.now() : dueTime;
      if (due < 0) {
        due = 0;
      }
      var n = 0;
      return scheduler.schedule(function() {
        if (!subscriber.closed) {
          subscriber.next(n++);
          if (0 <= intervalDuration) {
            this.schedule(void 0, intervalDuration);
          } else {
            subscriber.complete();
          }
        }
      }, due);
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/observable/merge.js
  function merge() {
    var args = [];
    for (var _i = 0; _i < arguments.length; _i++) {
      args[_i] = arguments[_i];
    }
    var scheduler = popScheduler(args);
    var concurrent = popNumber(args, Infinity);
    var sources = args;
    return !sources.length ? EMPTY : sources.length === 1 ? innerFrom(sources[0]) : mergeAll(concurrent)(from(sources, scheduler));
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/filter.js
  function filter(predicate, thisArg) {
    return operate(function(source, subscriber) {
      var index = 0;
      source.subscribe(createOperatorSubscriber(subscriber, function(value) {
        return predicate.call(thisArg, value, index++) && subscriber.next(value);
      }));
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/catchError.js
  function catchError(selector) {
    return operate(function(source, subscriber) {
      var innerSub = null;
      var syncUnsub = false;
      var handledResult;
      innerSub = source.subscribe(createOperatorSubscriber(subscriber, void 0, void 0, function(err) {
        handledResult = innerFrom(selector(err, catchError(selector)(source)));
        if (innerSub) {
          innerSub.unsubscribe();
          innerSub = null;
          handledResult.subscribe(subscriber);
        } else {
          syncUnsub = true;
        }
      }));
      if (syncUnsub) {
        innerSub.unsubscribe();
        innerSub = null;
        handledResult.subscribe(subscriber);
      }
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/scanInternals.js
  function scanInternals(accumulator, seed, hasSeed, emitOnNext, emitBeforeComplete) {
    return function(source, subscriber) {
      var hasState = hasSeed;
      var state = seed;
      var index = 0;
      source.subscribe(createOperatorSubscriber(subscriber, function(value) {
        var i = index++;
        state = hasState ? accumulator(state, value, i) : (hasState = true, value);
        emitOnNext && subscriber.next(state);
      }, emitBeforeComplete && function() {
        hasState && subscriber.next(state);
        subscriber.complete();
      }));
    };
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/concatMap.js
  function concatMap(project, resultSelector) {
    return isFunction(resultSelector) ? mergeMap(project, resultSelector, 1) : mergeMap(project, 1);
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/defaultIfEmpty.js
  function defaultIfEmpty(defaultValue) {
    return operate(function(source, subscriber) {
      var hasValue = false;
      source.subscribe(createOperatorSubscriber(subscriber, function(value) {
        hasValue = true;
        subscriber.next(value);
      }, function() {
        if (!hasValue) {
          subscriber.next(defaultValue);
        }
        subscriber.complete();
      }));
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/take.js
  function take(count) {
    return count <= 0 ? function() {
      return EMPTY;
    } : operate(function(source, subscriber) {
      var seen = 0;
      source.subscribe(createOperatorSubscriber(subscriber, function(value) {
        if (++seen <= count) {
          subscriber.next(value);
          if (count <= seen) {
            subscriber.complete();
          }
        }
      }));
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/ignoreElements.js
  function ignoreElements() {
    return operate(function(source, subscriber) {
      source.subscribe(createOperatorSubscriber(subscriber, noop));
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/mapTo.js
  function mapTo(value) {
    return map(function() {
      return value;
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/delayWhen.js
  function delayWhen(delayDurationSelector, subscriptionDelay) {
    if (subscriptionDelay) {
      return function(source) {
        return concat(subscriptionDelay.pipe(take(1), ignoreElements()), source.pipe(delayWhen(delayDurationSelector)));
      };
    }
    return mergeMap(function(value, index) {
      return innerFrom(delayDurationSelector(value, index)).pipe(take(1), mapTo(value));
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/delay.js
  function delay(due, scheduler) {
    if (scheduler === void 0) {
      scheduler = asyncScheduler;
    }
    var duration = timer(due, scheduler);
    return delayWhen(function() {
      return duration;
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/distinctUntilChanged.js
  function distinctUntilChanged(comparator, keySelector) {
    if (keySelector === void 0) {
      keySelector = identity;
    }
    comparator = comparator !== null && comparator !== void 0 ? comparator : defaultCompare;
    return operate(function(source, subscriber) {
      var previousKey;
      var first2 = true;
      source.subscribe(createOperatorSubscriber(subscriber, function(value) {
        var currentKey = keySelector(value);
        if (first2 || !comparator(previousKey, currentKey)) {
          first2 = false;
          previousKey = currentKey;
          subscriber.next(value);
        }
      }));
    });
  }
  function defaultCompare(a, b) {
    return a === b;
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/throwIfEmpty.js
  function throwIfEmpty(errorFactory) {
    if (errorFactory === void 0) {
      errorFactory = defaultErrorFactory;
    }
    return operate(function(source, subscriber) {
      var hasValue = false;
      source.subscribe(createOperatorSubscriber(subscriber, function(value) {
        hasValue = true;
        subscriber.next(value);
      }, function() {
        return hasValue ? subscriber.complete() : subscriber.error(errorFactory());
      }));
    });
  }
  function defaultErrorFactory() {
    return new EmptyError();
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/finalize.js
  function finalize(callback) {
    return operate(function(source, subscriber) {
      try {
        source.subscribe(subscriber);
      } finally {
        subscriber.add(callback);
      }
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/first.js
  function first(predicate, defaultValue) {
    var hasDefaultValue = arguments.length >= 2;
    return function(source) {
      return source.pipe(predicate ? filter(function(v, i) {
        return predicate(v, i, source);
      }) : identity, take(1), hasDefaultValue ? defaultIfEmpty(defaultValue) : throwIfEmpty(function() {
        return new EmptyError();
      }));
    };
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/isEmpty.js
  function isEmpty() {
    return operate(function(source, subscriber) {
      source.subscribe(createOperatorSubscriber(subscriber, function() {
        subscriber.next(false);
        subscriber.complete();
      }, function() {
        subscriber.next(true);
        subscriber.complete();
      }));
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/takeLast.js
  function takeLast(count) {
    return count <= 0 ? function() {
      return EMPTY;
    } : operate(function(source, subscriber) {
      var buffer = [];
      source.subscribe(createOperatorSubscriber(subscriber, function(value) {
        buffer.push(value);
        count < buffer.length && buffer.shift();
      }, function() {
        var e_1, _a;
        try {
          for (var buffer_1 = __values(buffer), buffer_1_1 = buffer_1.next(); !buffer_1_1.done; buffer_1_1 = buffer_1.next()) {
            var value = buffer_1_1.value;
            subscriber.next(value);
          }
        } catch (e_1_1) {
          e_1 = { error: e_1_1 };
        } finally {
          try {
            if (buffer_1_1 && !buffer_1_1.done && (_a = buffer_1.return))
              _a.call(buffer_1);
          } finally {
            if (e_1)
              throw e_1.error;
          }
        }
        subscriber.complete();
      }, void 0, function() {
        buffer = null;
      }));
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/last.js
  function last2(predicate, defaultValue) {
    var hasDefaultValue = arguments.length >= 2;
    return function(source) {
      return source.pipe(predicate ? filter(function(v, i) {
        return predicate(v, i, source);
      }) : identity, takeLast(1), hasDefaultValue ? defaultIfEmpty(defaultValue) : throwIfEmpty(function() {
        return new EmptyError();
      }));
    };
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/pairwise.js
  function pairwise() {
    return operate(function(source, subscriber) {
      var prev;
      var hasPrev = false;
      source.subscribe(createOperatorSubscriber(subscriber, function(value) {
        var p = prev;
        prev = value;
        hasPrev && subscriber.next([p, value]);
        hasPrev = true;
      }));
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/retryWhen.js
  function retryWhen(notifier) {
    return operate(function(source, subscriber) {
      var innerSub;
      var syncResub = false;
      var errors$;
      var subscribeForRetryWhen = function() {
        innerSub = source.subscribe(createOperatorSubscriber(subscriber, void 0, void 0, function(err) {
          if (!errors$) {
            errors$ = new Subject();
            innerFrom(notifier(errors$)).subscribe(createOperatorSubscriber(subscriber, function() {
              return innerSub ? subscribeForRetryWhen() : syncResub = true;
            }));
          }
          if (errors$) {
            errors$.next(err);
          }
        }));
        if (syncResub) {
          innerSub.unsubscribe();
          innerSub = null;
          syncResub = false;
          subscribeForRetryWhen();
        }
      };
      subscribeForRetryWhen();
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/scan.js
  function scan(accumulator, seed) {
    return operate(scanInternals(accumulator, seed, arguments.length >= 2, true));
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/share.js
  function share(options) {
    if (options === void 0) {
      options = {};
    }
    var _a = options.connector, connector = _a === void 0 ? function() {
      return new Subject();
    } : _a, _b = options.resetOnError, resetOnError = _b === void 0 ? true : _b, _c = options.resetOnComplete, resetOnComplete = _c === void 0 ? true : _c, _d = options.resetOnRefCountZero, resetOnRefCountZero = _d === void 0 ? true : _d;
    return function(wrapperSource) {
      var connection;
      var resetConnection;
      var subject;
      var refCount = 0;
      var hasCompleted = false;
      var hasErrored = false;
      var cancelReset = function() {
        resetConnection === null || resetConnection === void 0 ? void 0 : resetConnection.unsubscribe();
        resetConnection = void 0;
      };
      var reset = function() {
        cancelReset();
        connection = subject = void 0;
        hasCompleted = hasErrored = false;
      };
      var resetAndUnsubscribe = function() {
        var conn = connection;
        reset();
        conn === null || conn === void 0 ? void 0 : conn.unsubscribe();
      };
      return operate(function(source, subscriber) {
        refCount++;
        if (!hasErrored && !hasCompleted) {
          cancelReset();
        }
        var dest = subject = subject !== null && subject !== void 0 ? subject : connector();
        subscriber.add(function() {
          refCount--;
          if (refCount === 0 && !hasErrored && !hasCompleted) {
            resetConnection = handleReset(resetAndUnsubscribe, resetOnRefCountZero);
          }
        });
        dest.subscribe(subscriber);
        if (!connection && refCount > 0) {
          connection = new SafeSubscriber({
            next: function(value) {
              return dest.next(value);
            },
            error: function(err) {
              hasErrored = true;
              cancelReset();
              resetConnection = handleReset(reset, resetOnError, err);
              dest.error(err);
            },
            complete: function() {
              hasCompleted = true;
              cancelReset();
              resetConnection = handleReset(reset, resetOnComplete);
              dest.complete();
            }
          });
          innerFrom(source).subscribe(connection);
        }
      })(wrapperSource);
    };
  }
  function handleReset(reset, on) {
    var args = [];
    for (var _i = 2; _i < arguments.length; _i++) {
      args[_i - 2] = arguments[_i];
    }
    if (on === true) {
      reset();
      return;
    }
    if (on === false) {
      return;
    }
    var onSubscriber = new SafeSubscriber({
      next: function() {
        onSubscriber.unsubscribe();
        reset();
      }
    });
    return innerFrom(on.apply(void 0, __spreadArray([], __read(args)))).subscribe(onSubscriber);
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/shareReplay.js
  function shareReplay(configOrBufferSize, windowTime, scheduler) {
    var _a, _b, _c;
    var bufferSize;
    var refCount = false;
    if (configOrBufferSize && typeof configOrBufferSize === "object") {
      _a = configOrBufferSize.bufferSize, bufferSize = _a === void 0 ? Infinity : _a, _b = configOrBufferSize.windowTime, windowTime = _b === void 0 ? Infinity : _b, _c = configOrBufferSize.refCount, refCount = _c === void 0 ? false : _c, scheduler = configOrBufferSize.scheduler;
    } else {
      bufferSize = configOrBufferSize !== null && configOrBufferSize !== void 0 ? configOrBufferSize : Infinity;
    }
    return share({
      connector: function() {
        return new ReplaySubject(bufferSize, windowTime, scheduler);
      },
      resetOnError: true,
      resetOnComplete: false,
      resetOnRefCountZero: refCount
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/startWith.js
  function startWith() {
    var values = [];
    for (var _i = 0; _i < arguments.length; _i++) {
      values[_i] = arguments[_i];
    }
    var scheduler = popScheduler(values);
    return operate(function(source, subscriber) {
      (scheduler ? concat(values, source, scheduler) : concat(values, source)).subscribe(subscriber);
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/switchMap.js
  function switchMap(project, resultSelector) {
    return operate(function(source, subscriber) {
      var innerSubscriber = null;
      var index = 0;
      var isComplete = false;
      var checkComplete = function() {
        return isComplete && !innerSubscriber && subscriber.complete();
      };
      source.subscribe(createOperatorSubscriber(subscriber, function(value) {
        innerSubscriber === null || innerSubscriber === void 0 ? void 0 : innerSubscriber.unsubscribe();
        var innerIndex = 0;
        var outerIndex = index++;
        innerFrom(project(value, outerIndex)).subscribe(innerSubscriber = createOperatorSubscriber(subscriber, function(innerValue) {
          return subscriber.next(resultSelector ? resultSelector(value, innerValue, outerIndex, innerIndex++) : innerValue);
        }, function() {
          innerSubscriber = null;
          checkComplete();
        }));
      }, function() {
        isComplete = true;
        checkComplete();
      }));
    });
  }

  // ../../node_modules/rxjs/dist/esm5/internal/operators/tap.js
  function tap(observerOrNext, error, complete) {
    var tapObserver = isFunction(observerOrNext) || error || complete ? { next: observerOrNext, error, complete } : observerOrNext;
    return tapObserver ? operate(function(source, subscriber) {
      var _a;
      (_a = tapObserver.subscribe) === null || _a === void 0 ? void 0 : _a.call(tapObserver);
      var isUnsub = true;
      source.subscribe(createOperatorSubscriber(subscriber, function(value) {
        var _a2;
        (_a2 = tapObserver.next) === null || _a2 === void 0 ? void 0 : _a2.call(tapObserver, value);
        subscriber.next(value);
      }, function() {
        var _a2;
        isUnsub = false;
        (_a2 = tapObserver.complete) === null || _a2 === void 0 ? void 0 : _a2.call(tapObserver);
        subscriber.complete();
      }, function(err) {
        var _a2;
        isUnsub = false;
        (_a2 = tapObserver.error) === null || _a2 === void 0 ? void 0 : _a2.call(tapObserver, err);
        subscriber.error(err);
      }, function() {
        var _a2, _b;
        if (isUnsub) {
          (_a2 = tapObserver.unsubscribe) === null || _a2 === void 0 ? void 0 : _a2.call(tapObserver);
        }
        (_b = tapObserver.finalize) === null || _b === void 0 ? void 0 : _b.call(tapObserver);
      }));
    }) : identity;
  }

  // ../../node_modules/rxjs/dist/esm5/internal/ajax/getXHRResponse.js
  function getXHRResponse(xhr) {
    switch (xhr.responseType) {
      case "json": {
        if ("response" in xhr) {
          return xhr.response;
        } else {
          var ieXHR = xhr;
          return JSON.parse(ieXHR.responseText);
        }
      }
      case "document":
        return xhr.responseXML;
      case "text":
      default: {
        if ("response" in xhr) {
          return xhr.response;
        } else {
          var ieXHR = xhr;
          return ieXHR.responseText;
        }
      }
    }
  }

  // ../../node_modules/rxjs/dist/esm5/internal/ajax/AjaxResponse.js
  var AjaxResponse = function() {
    function AjaxResponse2(originalEvent, xhr, request, type) {
      if (type === void 0) {
        type = "download_load";
      }
      this.originalEvent = originalEvent;
      this.xhr = xhr;
      this.request = request;
      this.type = type;
      var status = xhr.status, responseType = xhr.responseType;
      this.status = status !== null && status !== void 0 ? status : 0;
      this.responseType = responseType !== null && responseType !== void 0 ? responseType : "";
      var allHeaders = xhr.getAllResponseHeaders();
      this.responseHeaders = allHeaders ? allHeaders.split("\n").reduce(function(headers, line) {
        var index = line.indexOf(": ");
        headers[line.slice(0, index)] = line.slice(index + 2);
        return headers;
      }, {}) : {};
      this.response = getXHRResponse(xhr);
      var loaded = originalEvent.loaded, total = originalEvent.total;
      this.loaded = loaded;
      this.total = total;
    }
    return AjaxResponse2;
  }();

  // ../../node_modules/rxjs/dist/esm5/internal/ajax/errors.js
  var AjaxError = createErrorClass(function(_super) {
    return function AjaxErrorImpl(message, xhr, request) {
      this.message = message;
      this.name = "AjaxError";
      this.xhr = xhr;
      this.request = request;
      this.status = xhr.status;
      this.responseType = xhr.responseType;
      var response;
      try {
        response = getXHRResponse(xhr);
      } catch (err) {
        response = xhr.responseText;
      }
      this.response = response;
    };
  });
  var AjaxTimeoutError = function() {
    function AjaxTimeoutErrorImpl(xhr, request) {
      AjaxError.call(this, "ajax timeout", xhr, request);
      this.name = "AjaxTimeoutError";
      return this;
    }
    AjaxTimeoutErrorImpl.prototype = Object.create(AjaxError.prototype);
    return AjaxTimeoutErrorImpl;
  }();

  // ../../node_modules/rxjs/dist/esm5/internal/ajax/ajax.js
  function ajaxGet(url, headers) {
    return ajax({ method: "GET", url, headers });
  }
  function ajaxPost(url, body, headers) {
    return ajax({ method: "POST", url, body, headers });
  }
  function ajaxDelete(url, headers) {
    return ajax({ method: "DELETE", url, headers });
  }
  function ajaxPut(url, body, headers) {
    return ajax({ method: "PUT", url, body, headers });
  }
  function ajaxPatch(url, body, headers) {
    return ajax({ method: "PATCH", url, body, headers });
  }
  var mapResponse = map(function(x) {
    return x.response;
  });
  function ajaxGetJSON(url, headers) {
    return mapResponse(ajax({
      method: "GET",
      url,
      headers
    }));
  }
  var ajax = function() {
    var create = function(urlOrConfig) {
      var config2 = typeof urlOrConfig === "string" ? {
        url: urlOrConfig
      } : urlOrConfig;
      return fromAjax(config2);
    };
    create.get = ajaxGet;
    create.post = ajaxPost;
    create.delete = ajaxDelete;
    create.put = ajaxPut;
    create.patch = ajaxPatch;
    create.getJSON = ajaxGetJSON;
    return create;
  }();
  var UPLOAD = "upload";
  var DOWNLOAD = "download";
  var LOADSTART = "loadstart";
  var PROGRESS = "progress";
  var LOAD = "load";
  function fromAjax(init) {
    return new Observable(function(destination) {
      var _a, _b;
      var config2 = __assign7({ async: true, crossDomain: false, withCredentials: false, method: "GET", timeout: 0, responseType: "json" }, init);
      var queryParams = config2.queryParams, configuredBody = config2.body, configuredHeaders = config2.headers;
      var url = config2.url;
      if (!url) {
        throw new TypeError("url is required");
      }
      if (queryParams) {
        var searchParams_1;
        if (url.includes("?")) {
          var parts = url.split("?");
          if (2 < parts.length) {
            throw new TypeError("invalid url");
          }
          searchParams_1 = new URLSearchParams(parts[1]);
          new URLSearchParams(queryParams).forEach(function(value, key2) {
            return searchParams_1.set(key2, value);
          });
          url = parts[0] + "?" + searchParams_1;
        } else {
          searchParams_1 = new URLSearchParams(queryParams);
          url = url + "?" + searchParams_1;
        }
      }
      var headers = {};
      if (configuredHeaders) {
        for (var key in configuredHeaders) {
          if (configuredHeaders.hasOwnProperty(key)) {
            headers[key.toLowerCase()] = configuredHeaders[key];
          }
        }
      }
      var crossDomain = config2.crossDomain;
      if (!crossDomain && !("x-requested-with" in headers)) {
        headers["x-requested-with"] = "XMLHttpRequest";
      }
      var withCredentials = config2.withCredentials, xsrfCookieName = config2.xsrfCookieName, xsrfHeaderName = config2.xsrfHeaderName;
      if ((withCredentials || !crossDomain) && xsrfCookieName && xsrfHeaderName) {
        var xsrfCookie = (_b = (_a = document === null || document === void 0 ? void 0 : document.cookie.match(new RegExp("(^|;\\s*)(" + xsrfCookieName + ")=([^;]*)"))) === null || _a === void 0 ? void 0 : _a.pop()) !== null && _b !== void 0 ? _b : "";
        if (xsrfCookie) {
          headers[xsrfHeaderName] = xsrfCookie;
        }
      }
      var body = extractContentTypeAndMaybeSerializeBody(configuredBody, headers);
      var _request = __assign7(__assign7({}, config2), {
        url,
        headers,
        body
      });
      var xhr;
      xhr = init.createXHR ? init.createXHR() : new XMLHttpRequest();
      {
        var progressSubscriber_1 = init.progressSubscriber, _c = init.includeDownloadProgress, includeDownloadProgress = _c === void 0 ? false : _c, _d = init.includeUploadProgress, includeUploadProgress = _d === void 0 ? false : _d;
        var addErrorEvent = function(type, errorFactory) {
          xhr.addEventListener(type, function() {
            var _a2;
            var error = errorFactory();
            (_a2 = progressSubscriber_1 === null || progressSubscriber_1 === void 0 ? void 0 : progressSubscriber_1.error) === null || _a2 === void 0 ? void 0 : _a2.call(progressSubscriber_1, error);
            destination.error(error);
          });
        };
        addErrorEvent("timeout", function() {
          return new AjaxTimeoutError(xhr, _request);
        });
        addErrorEvent("abort", function() {
          return new AjaxError("aborted", xhr, _request);
        });
        var createResponse_1 = function(direction, event) {
          return new AjaxResponse(event, xhr, _request, direction + "_" + event.type);
        };
        var addProgressEvent_1 = function(target, type, direction) {
          target.addEventListener(type, function(event) {
            destination.next(createResponse_1(direction, event));
          });
        };
        if (includeUploadProgress) {
          [LOADSTART, PROGRESS, LOAD].forEach(function(type) {
            return addProgressEvent_1(xhr.upload, type, UPLOAD);
          });
        }
        if (progressSubscriber_1) {
          [LOADSTART, PROGRESS].forEach(function(type) {
            return xhr.upload.addEventListener(type, function(e) {
              var _a2;
              return (_a2 = progressSubscriber_1 === null || progressSubscriber_1 === void 0 ? void 0 : progressSubscriber_1.next) === null || _a2 === void 0 ? void 0 : _a2.call(progressSubscriber_1, e);
            });
          });
        }
        if (includeDownloadProgress) {
          [LOADSTART, PROGRESS].forEach(function(type) {
            return addProgressEvent_1(xhr, type, DOWNLOAD);
          });
        }
        var emitError_1 = function(status) {
          var msg = "ajax error" + (status ? " " + status : "");
          destination.error(new AjaxError(msg, xhr, _request));
        };
        xhr.addEventListener("error", function(e) {
          var _a2;
          (_a2 = progressSubscriber_1 === null || progressSubscriber_1 === void 0 ? void 0 : progressSubscriber_1.error) === null || _a2 === void 0 ? void 0 : _a2.call(progressSubscriber_1, e);
          emitError_1();
        });
        xhr.addEventListener(LOAD, function(event) {
          var _a2, _b2;
          var status = xhr.status;
          if (status < 400) {
            (_a2 = progressSubscriber_1 === null || progressSubscriber_1 === void 0 ? void 0 : progressSubscriber_1.complete) === null || _a2 === void 0 ? void 0 : _a2.call(progressSubscriber_1);
            var response = void 0;
            try {
              response = createResponse_1(DOWNLOAD, event);
            } catch (err) {
              destination.error(err);
              return;
            }
            destination.next(response);
            destination.complete();
          } else {
            (_b2 = progressSubscriber_1 === null || progressSubscriber_1 === void 0 ? void 0 : progressSubscriber_1.error) === null || _b2 === void 0 ? void 0 : _b2.call(progressSubscriber_1, event);
            emitError_1(status);
          }
        });
      }
      var user = _request.user, method = _request.method, async2 = _request.async;
      if (user) {
        xhr.open(method, url, async2, user, _request.password);
      } else {
        xhr.open(method, url, async2);
      }
      if (async2) {
        xhr.timeout = _request.timeout;
        xhr.responseType = _request.responseType;
      }
      if ("withCredentials" in xhr) {
        xhr.withCredentials = _request.withCredentials;
      }
      for (var key in headers) {
        if (headers.hasOwnProperty(key)) {
          xhr.setRequestHeader(key, headers[key]);
        }
      }
      if (body) {
        xhr.send(body);
      } else {
        xhr.send();
      }
      return function() {
        if (xhr && xhr.readyState !== 4) {
          xhr.abort();
        }
      };
    });
  }
  function extractContentTypeAndMaybeSerializeBody(body, headers) {
    var _a;
    if (!body || typeof body === "string" || isFormData(body) || isURLSearchParams(body) || isArrayBuffer(body) || isFile(body) || isBlob(body) || isReadableStream(body)) {
      return body;
    }
    if (isArrayBufferView(body)) {
      return body.buffer;
    }
    if (typeof body === "object") {
      headers["content-type"] = (_a = headers["content-type"]) !== null && _a !== void 0 ? _a : "application/json;charset=utf-8";
      return JSON.stringify(body);
    }
    throw new TypeError("Unknown body type");
  }
  var _toString = Object.prototype.toString;
  function toStringCheck(obj, name) {
    return _toString.call(obj) === "[object " + name + "]";
  }
  function isArrayBuffer(body) {
    return toStringCheck(body, "ArrayBuffer");
  }
  function isFile(body) {
    return toStringCheck(body, "File");
  }
  function isBlob(body) {
    return toStringCheck(body, "Blob");
  }
  function isArrayBufferView(body) {
    return typeof ArrayBuffer !== "undefined" && ArrayBuffer.isView(body);
  }
  function isFormData(body) {
    return typeof FormData !== "undefined" && body instanceof FormData;
  }
  function isURLSearchParams(body) {
    return typeof URLSearchParams !== "undefined" && body instanceof URLSearchParams;
  }
  function isReadableStream(body) {
    return typeof ReadableStream !== "undefined" && body instanceof ReadableStream;
  }

  // src/index.js
  var CLIENT_SUBSCRIPTION_API_VERSION = 1;
  var Dataset2 = Dataset;
  var File2 = File;
  var EdgeFile2 = EdgeFile;
  var NodeFile2 = NodeFile;
  var Client2 = class extends Client {
    constructor(username, password, org = void 0, protocol = "https", host = "hub.graphistry.com", clientProtocolHostname, version) {
      super(username, password, org, protocol, host, clientProtocolHostname, window.fetch.bind(window), version, "@graphistry/client-api");
    }
  };
  var ClientPKey2 = class extends ClientPKey {
    constructor(personalKeyId, personalKeySecret, org = void 0, protocol = "https", host = "hub.graphistry.com", clientProtocolHostname, version) {
      super(personalKeyId, personalKeySecret, org, protocol, host, clientProtocolHostname, window.fetch.bind(window), version, "@graphistry/client-api");
    }
  };
  var chainList = {};
  function makeCaller(modelName, ...args) {
    return switchMap((g) => {
      console.debug("makeCaller switchMap", { g });
      return new Observable((subscriber) => {
        console.debug("caller hit", modelName, args, { g });
        let runs = 0;
        const sub = g.models[modelName].call(...args).subscribe((x) => {
          runs++;
          console.debug("caller tick", x, { runs });
          subscriber.next(x);
        }, (e) => {
          runs++;
          console.error("caller error", e, { runs });
          subscriber.error(e);
        }, () => {
          console.debug("caller complete", modelName, args, { runs });
          subscriber.complete();
        });
        return () => {
          console.debug("caller unsub skip", modelName, args, { runs });
          sub.unsubscribe();
        };
      }).pipe(tap((v) => console.debug("caller got", modelName, args, v, { g })), map((v) => g.updateStateWithResult(v)));
    });
  }
  function makeCallerJSON(modelName, ...args) {
    return switchMap((g) => of(g).pipe(makeCaller(modelName, ...args), map((state) => {
      const { json } = state.result || {};
      return state.updateStateWithResult(json && json.toJSON ? json.toJSON() : json);
    })));
  }
  function makeGetter(modelName, ...args) {
    return switchMap((g) => {
      return new Observable((subscriber) => {
        console.debug("getter hit", modelName, args);
        const sub = g.models[modelName].get(...args).subscribe((x) => {
          subscriber.next(x);
        }, (e) => {
          subscriber.error(e);
        }, () => {
          console.debug("getter complete", modelName, args);
          subscriber.complete();
        });
        return () => {
          console.debug("getter unsub", modelName, args);
          sub.unsubscribe();
        };
      }).pipe(tap((v) => console.debug("getter got", modelName, args, v)), map((v) => g.updateStateWithResult(v)));
    });
  }
  function makeGetterJSON(modelName, ...args) {
    return switchMap((g) => of(g).pipe(makeGetter(modelName, ...args)));
  }
  function makeSetterWithModel(modelName, valuesFromModel) {
    return switchMap((g) => {
      const values = valuesFromModel(g.models[modelName]);
      const out = g.models[modelName].set(...values);
      return new Observable((subscriber) => {
        console.debug("starting makeSetterWithModel postMessage cmds", values);
        const sub = out.subscribe((v) => {
          subscriber.next(v);
        }, (e) => {
          subscriber.error({ msg: "iframe setter fail", e, modelName, values });
        }, () => {
          subscriber.complete();
        });
        return () => {
          console.debug("finished makeSetterWithModel; unsubscribe postMessage", { sub, values });
          sub.unsubscribe();
        };
      }).pipe(tap((v) => {
        console.debug("setter resp pre", v);
      }), map(({ json }) => g.updateStateWithResult(json.toJSON())), tap((v) => {
        console.debug("setter resp post", v);
      }));
    });
  }
  function makeSetter(modelName, ...values) {
    return makeSetterWithModel(modelName, () => {
      return values;
    });
  }
  function encodeColor(graphType, attribute, variation, colorsOrMapping) {
    const colorDict = Array.isArray(colorsOrMapping) ? { colors: colorsOrMapping } : { mapping: colorsOrMapping };
    const value = (0, import_falcor_json_graph.$value)(`encodings.${graphType}.color`, __spreadValues({
      reset: attribute === void 0,
      variation,
      name: "user_" + Math.random(),
      encodingType: "color",
      graphType,
      attribute
    }, colorDict));
    return makeSetter("view", value);
  }
  chainList.encodeColor = encodeColor;
  function encodingReset(graphType, encodingType) {
    return (0, import_falcor_json_graph.$value)(`encodings.${graphType}.${encodingType}`, { reset: true, name: "user_" + Math.random(), encodingType, graphType });
  }
  function resetColor(graphType) {
    return graphType ? encodeColor(graphType) : makeSetter("view", encodingReset("point", "color"), encodingReset("edge", "color"));
  }
  chainList.resetColor = resetColor;
  function encodePointColor(opts) {
    const args = ["point"];
    if (opts !== void 0) {
      if (opts instanceof Array) {
        for (let v of opts) {
          args.push(v);
        }
      } else if (typeof opts === "string") {
        args.push(opts);
      }
    }
    return encodeColor.apply(this, args);
  }
  chainList.encodePointColor = encodePointColor;
  function resetPointColor() {
    return encodePointColor(void 0);
  }
  chainList.resetPointColor = resetPointColor;
  function encodeEdgeColor(opts) {
    const args = ["edge"];
    if (opts !== void 0) {
      if (opts instanceof Array) {
        for (let v of opts) {
          args.push(v);
        }
      } else if (typeof opts === "string") {
        args.push(opts);
      }
    }
    return encodeColor.apply(this, args);
  }
  chainList.encodeEdgeColor = encodeEdgeColor;
  function resetEdgeColor() {
    return encodeEdgeColor(void 0);
  }
  chainList.resetEdgeColor = resetEdgeColor;
  function encodeAxis(axis) {
    const isReset = axis === void 0 || axis === null;
    let rows;
    if (isReset) {
      rows = void 0;
    } else if (Array.isArray(axis)) {
      rows = axis;
    } else if (typeof axis === "object") {
      if ("rows" in axis && Array.isArray(axis.rows)) {
        rows = axis.rows;
      } else {
        const keys = Object.keys(axis);
        const isLegacyAxis = keys.some((key) => ["x", "y", "z"].includes(key));
        if (!isLegacyAxis) {
          throw new TypeError("encodeAxis(axis) expects an array of axis rows, an object with a rows array, a legacy { x, y, z } object, or null/undefined to reset");
        }
        console.warn("encodeAxis({ x, y, z }) is deprecated; use an array of axis rows or { rows: [...] } instead.");
        rows = [axis];
      }
    } else {
      throw new TypeError("encodeAxis(axis) expects an array of axis rows, an object with a rows array, a legacy { x, y, z } object, or null/undefined to reset");
    }
    const value = (0, import_falcor_json_graph.$value)(`encodings.point.axis`, {
      reset: isReset,
      name: "user_" + Math.random(),
      encodingType: "axis",
      graphType: "point",
      attribute: "degree",
      variation: "categorical",
      rows
    });
    return makeSetter("view", value);
  }
  chainList.encodeAxis = encodeAxis;
  function encodeIcons(graphType, attribute, mapping) {
    const value = (0, import_falcor_json_graph.$value)(`encodings.${graphType}.icon`, {
      reset: attribute === void 0,
      name: "user_" + Math.random(),
      encodingType: "icon",
      graphType,
      attribute,
      mapping
    });
    return makeSetter("view", value);
  }
  chainList.encodeIcons = encodeIcons;
  function resetIcons(graphType) {
    return graphType ? encodeIcons(graphType) : makeSetter("view", encodingReset("point", "icon"), encodingReset("edge", "icon"));
  }
  chainList.resetIcons = resetIcons;
  function encodePointIcons(opts) {
    const args = ["point"];
    if (opts !== void 0) {
      if (opts instanceof Array) {
        for (let v of opts) {
          args.push(v);
        }
      } else if (typeof opts === "string") {
        args.push(opts);
      }
    }
    return encodeIcons.apply(this, args);
  }
  chainList.encodePointIcons = encodePointIcons;
  function resetPointIcons() {
    return encodeIcons("point");
  }
  function encodeEdgeIcons(opts) {
    const args = ["edge"];
    if (opts !== void 0) {
      if (opts instanceof Array) {
        for (let v of opts) {
          args.push(v);
        }
      } else if (typeof opts === "string") {
        args.push(opts);
      }
    }
    return encodeIcons.apply(this, args);
  }
  chainList.encodeEdgeIcons = encodeEdgeIcons;
  function resetEdgeIcons() {
    return encodeIcons("edge");
  }
  chainList.resetEdgeIcons = resetEdgeIcons;
  function encodeSize(graphType, attribute, mapping) {
    const value = (0, import_falcor_json_graph.$value)(`encodings.${graphType}.size`, __spreadValues({
      reset: attribute === void 0,
      name: "user_" + Math.random(),
      encodingType: "size",
      graphType,
      attribute
    }, mapping ? { mapping } : {}));
    return makeSetter("view", value);
  }
  chainList.encodeSize = encodeSize;
  function resetSize(graphType = "point") {
    return encodeSize(graphType);
  }
  chainList.resetSize = resetSize;
  function encodePointSize(opts) {
    const args = ["point"];
    if (opts !== void 0) {
      const attribute = opts instanceof Array ? opts[0] : opts;
      args.push(attribute);
      if (opts instanceof Array && opts.length > 1) {
        const mapping = opts[1];
        args.push(mapping);
      }
    }
    return encodeSize.apply(this, args);
  }
  chainList.encodePointSize = encodePointSize;
  function resetPointSize() {
    return encodeSize("point");
  }
  chainList.resetPointSize = resetPointSize;
  function togglePanel(panel, turnOn) {
    if (!panel) {
      return map((g) => g);
    }
    if (Array.isArray(panel)) {
      turnOn = panel.length > 1 ? panel[1] : void 0;
      panel = panel[0];
    }
    if (turnOn) {
      return makeSetterWithModel("view", (view) => {
        const values = [
          (0, import_falcor_json_graph.$value)(`filters.controls[0].selected`, panel === "filters"),
          (0, import_falcor_json_graph.$value)(`scene.controls[1].selected`, panel === "scene"),
          (0, import_falcor_json_graph.$value)(`labels.controls[0].selected`, panel === "labels"),
          (0, import_falcor_json_graph.$value)(`layout.controls[0].selected`, panel === "layout"),
          (0, import_falcor_json_graph.$value)(`exclusions.controls[0].selected`, panel === "exclusions"),
          (0, import_falcor_json_graph.$value)(`panels.left`, panel === "filters" ? (0, import_falcor_json_graph.$ref)(view._path.concat(`filters`)) : panel === "scene" ? (0, import_falcor_json_graph.$ref)(view._path.concat(`scene`)) : panel === "labels" ? (0, import_falcor_json_graph.$ref)(view._path.concat(`labels`)) : panel === "layout" ? (0, import_falcor_json_graph.$ref)(view._path.concat(`layout`)) : (0, import_falcor_json_graph.$ref)(view._path.concat(`exclusions`)))
        ];
        return values;
      });
    } else {
      const values = [
        (0, import_falcor_json_graph.$value)(`panels.left`, void 0),
        (0, import_falcor_json_graph.$value)(`filters.controls[0].selected`, false),
        (0, import_falcor_json_graph.$value)(`scene.controls[1].selected`, false),
        (0, import_falcor_json_graph.$value)(`labels.controls[0].selected`, false),
        (0, import_falcor_json_graph.$value)(`layout.controls[0].selected`, false),
        (0, import_falcor_json_graph.$value)(`exclusions.controls[0].selected`, false)
      ];
      return makeSetter("view", ...values);
    }
  }
  chainList.togglePanel = togglePanel;
  function toggleClustering(selected) {
    const values = [
      (0, import_falcor_json_graph.$value)(`scene.simulating`, selected),
      (0, import_falcor_json_graph.$value)(`scene.controls[0].selected`, selected)
    ];
    return makeSetter("view", ...values);
  }
  chainList.toggleClustering = toggleClustering;
  function encodeDefaultIcons(graphType, attribute, mapping) {
    const value = (0, import_falcor_json_graph.$value)(`encodings.defaults.${graphType}.icon`, {
      reset: attribute === void 0,
      name: "user_" + Math.random(),
      encodingType: "icon",
      graphType,
      attribute,
      mapping
    });
    return makeSetter("view", value);
  }
  chainList.encodeDefaultIcons = encodeDefaultIcons;
  function encodeDefaultPointIcons(opts) {
    const args = ["point"];
    if (opts !== void 0) {
      const attribute = opts instanceof Array ? opts[0] : opts;
      args.push(attribute);
      if (opts instanceof Array && opts.length > 1) {
        const mapping = opts[1];
        args.push(mapping);
      }
    }
    return encodeDefaultIcons.apply(this, args);
  }
  chainList.encodeDefaultPointIcons = encodeDefaultPointIcons;
  function encodeDefaultEdgeIcons(opts) {
    const args = ["edge"];
    if (opts !== void 0) {
      const attribute = opts instanceof Array ? opts[0] : opts;
      args.push(attribute);
      if (opts instanceof Array && opts.length > 1) {
        const mapping = opts[1];
        args.push(mapping);
      }
    }
    return encodeDefaultIcons.apply(this, args);
  }
  chainList.encodeDefaultEdgeIcons = encodeDefaultEdgeIcons;
  function encodeDefaultSize(graphType, attribute, mapping) {
    const value = (0, import_falcor_json_graph.$value)(`encodings.defaults.${graphType}.size`, {
      reset: attribute === void 0,
      name: "user_" + Math.random(),
      encodingType: "size",
      graphType,
      attribute,
      mapping
    });
    return makeSetter("view", value);
  }
  chainList.encodeDefaultSize = encodeDefaultSize;
  function encodeDefaultPointSize(opts) {
    const args = ["point"];
    if (opts !== void 0) {
      const attribute = opts instanceof Array ? opts[0] : opts;
      args.push(attribute);
      if (opts instanceof Array && opts.length > 1) {
        const mapping = opts[1];
        args.push(mapping);
      }
    }
    return encodeDefaultSize.apply(this, args);
  }
  chainList.encodeDefaultPointSize = encodeDefaultPointSize;
  function encodeDefaultEdgeSize(opts) {
    const args = ["edge"];
    if (opts !== void 0) {
      const attribute = opts instanceof Array ? opts[0] : opts;
      args.push(attribute);
      if (opts instanceof Array && opts.length > 1) {
        const mapping = opts[1];
        args.push(mapping);
      }
    }
    return encodeDefaultSize.apply(this, args);
  }
  chainList.encodeDefaultEdgeSize = encodeDefaultEdgeSize;
  function encodeDefaultColor(graphType, attribute, variation, colorsOrMapping) {
    const colorDict = Array.isArray(colorsOrMapping) ? { colors: colorsOrMapping } : { mapping: colorsOrMapping };
    const value = (0, import_falcor_json_graph.$value)(`encodings.defaults.${graphType}.color`, __spreadValues({
      reset: attribute === void 0,
      variation,
      name: "user_" + Math.random(),
      encodingType: "color",
      graphType,
      attribute
    }, colorDict));
    return makeSetter("view", value);
  }
  chainList.encodeDefaultColor = encodeDefaultColor;
  function encodeDefaultPointColor(opts) {
    const args = ["point"];
    if (opts !== void 0) {
      if (opts instanceof Array) {
        for (let v of opts) {
          args.push(v);
        }
      } else if (typeof opts === "string") {
        args.push(opts);
      }
    }
    return encodeDefaultColor.apply(this, args);
  }
  chainList.encodeDefaultPointColor = encodeDefaultPointColor;
  function encodeDefaultEdgeColor(opts) {
    const args = ["edge"];
    if (opts !== void 0) {
      if (opts instanceof Array) {
        for (let v of opts) {
          args.push(v);
        }
      } else if (typeof opts === "string") {
        args.push(opts);
      }
    }
    return encodeDefaultColor.apply(this, args);
  }
  chainList.encodeDefaultEdgeColor = encodeDefaultEdgeColor;
  function toggleInspector(turnOn) {
    if (!turnOn) {
      const values = [
        (0, import_falcor_json_graph.$value)(`panels.bottom`, void 0),
        (0, import_falcor_json_graph.$value)(`inspector.controls[0].selected`, false)
      ];
      return makeSetter("view", ...values);
    } else {
      return makeSetterWithModel("view", (view) => {
        const values = [
          (0, import_falcor_json_graph.$value)(`inspector.controls[0].selected`, true),
          (0, import_falcor_json_graph.$value)(`panels.bottom`, (0, import_falcor_json_graph.$ref)(view._path.concat(`inspector`)))
        ];
        return values;
      });
    }
  }
  chainList.toggleInspector = toggleInspector;
  function toggleTimebars(turnOn) {
    if (!turnOn) {
      const values = [
        (0, import_falcor_json_graph.$value)(`panels.bottom`, void 0),
        (0, import_falcor_json_graph.$value)(`timebars.controls[0].selected`, false)
      ];
      return makeSetter("view", ...values);
    } else {
      return makeSetterWithModel("view", (view) => {
        const values = [
          (0, import_falcor_json_graph.$value)(`timebars.controls[0].selected`, true),
          (0, import_falcor_json_graph.$value)(`panels.bottom`, (0, import_falcor_json_graph.$ref)(view._path.concat(`timebars`)))
        ];
        return values;
      });
    }
  }
  chainList.toggleTimebars = toggleTimebars;
  function toggleHistograms(turnOn) {
    return makeSetterWithModel("view", (view) => {
      if (!turnOn) {
        return [
          (0, import_falcor_json_graph.$value)(`panels.right`, void 0),
          (0, import_falcor_json_graph.$value)(`histograms.controls[0].selected`, false)
        ];
      } else {
        return [
          (0, import_falcor_json_graph.$value)(`histograms.controls[0].selected`, true),
          (0, import_falcor_json_graph.$value)(`panels.right`, (0, import_falcor_json_graph.$ref)(view._path.concat(`histograms`)))
        ];
      }
    });
  }
  chainList.toggleHistograms = toggleHistograms;
  function tickClustering(ticks = 1e3) {
    if (typeof ticks !== "number") {
      return map((g) => g);
    }
    return switchMap((g) => of(g).pipe(toggleClustering(true), delay(ticks), toggleClustering(false), takeLast(1)));
  }
  chainList.tickClustering = tickClustering;
  function autocenter(percentile) {
    return makeCallerJSON("view", "autocenter", [percentile]);
  }
  chainList.autocenter = autocenter;
  function getCurrentWorkbook() {
    return makeGetterJSON("workbook", "id");
  }
  chainList.getCurrentWorkbook = getCurrentWorkbook;
  function saveWorkbook() {
    return makeCallerJSON("workbook", "save", []);
  }
  chainList.saveWorkbook = saveWorkbook;
  function toggleToolbar(show) {
    return updateSetting("showToolbar", !!show);
  }
  chainList.toggleToolbar = toggleToolbar;
  function addFilter(expr) {
    return expr ? makeCaller("view", "filters.add", [expr]) : map((g) => g);
  }
  chainList.addFilter = addFilter;
  function addFilters(expr) {
    if (typeof expr === "string") {
      return addFilter(expr);
    }
    if (!Array.isArray(expr)) {
      throw new Error("Expected an array of filters");
    }
    return switchMap((g) => {
      const observables = expr.length > 0 ? expr.map((e) => of(g).pipe(addFilter(e))) : [of(null)];
      return forkJoin(observables).pipe(map((results) => {
        const finalResults = expr.length > 0 ? results : [];
        return g.updateStateWithResult(finalResults);
      }));
    });
  }
  chainList.addFilters = addFilters;
  function resetFilters() {
    return makeCaller("view", "filters.reset", []);
  }
  chainList.resetFilters = resetFilters;
  function addExclusion(expr) {
    return expr ? makeCaller("view", "exclusions.add", [expr]) : map((g) => g);
  }
  chainList.addExclusion = addExclusion;
  function addExclusions(expr) {
    if (typeof expr === "string") {
      return addExclusion(expr);
    }
    if (!Array.isArray(expr)) {
      throw new Error("Expected an array of exclusions");
    }
    return switchMap((g) => {
      const observables = expr.length > 0 ? expr.map((e) => of(g).pipe(addExclusion(e))) : [of(null)];
      return forkJoin(observables).pipe(map((results) => {
        const finalResults = expr.length > 0 ? results : [];
        return g.updateStateWithResult(finalResults);
      }));
    });
  }
  chainList.addExclusions = addExclusions;
  function resetExclusions() {
    return makeCaller("view", "exclusions.reset", []);
  }
  chainList.resetExclusions = resetExclusions;
  function setSelectionExternal({ point = [], edge = [] } = {}) {
    return makeCaller("view", "selection.setExternal", { point, edge });
  }
  chainList.setSelectionExternal = setSelectionExternal;
  function setHighlightExternal({ point = [], edge = [], darken = true } = {}) {
    return makeCaller("view", "highlight.setExternal", { point, edge });
  }
  chainList.setHighlightExternal = setHighlightExternal;
  var G_API_SETTINGS = {
    "showToolbar": ["view", "toolbar.visible"],
    "pruneOrphans": ["view", "pruneOrphans"],
    "showArrows": ["view", "scene.renderer.showArrows"],
    "background": ["view", "scene.renderer.background.color"],
    "edgeOpacity": ["view", "scene.renderer.edges.opacity"],
    "edgeSize": ["view", "scene.renderer.edges.scaling"],
    "edgeCurvature": ["view", "scene.renderer.edges.curvature"],
    "pointOpacity": ["view", "scene.renderer.points.opacity"],
    "pointSize": ["view", "scene.renderer.points.scaling"],
    "neighborhoodHighlight": ["view", "scene.renderer.points.neighborhoodHighlight"],
    "neighborhoodHighlightHops": ["view", "scene.renderer.points.neighborhoodHighlightHops"],
    "neighbhorhoodHighlight": ["view", "scene.renderer.points.neighborhoodHighlight"],
    "neighbhorhoodHighlightHops": ["view", "scene.renderer.points.neighborhoodHighlightHops"],
    "zoom": ["view", "camera.zoom"],
    "center": ["view", 'camera.center["x", "y", "z"]'],
    "labelOpacity": ["view", "labels.opacity"],
    "labelEnabled": ["view", "labels.enabled"],
    "labelPropertiesEnabled": ["view", "labels.propertiesEnabled"],
    "labelInspectorEnabled": ["view", "labels.inspectorEnabled"],
    "labelShowActions": ["view", "labels.showActions"],
    "labelPOI": ["view", "labels.poiEnabled"],
    "labelLabelPOI": ["view", "labels.poiLabelEnabled"],
    "labelPOIMax": ["view", "labels.poiMax"],
    "labelHighlightEnabled": ["view", "labels.highlightEnabled"],
    "labelColor": ["view", "labels.foreground.color"],
    "labelBackground": ["view", "labels.background.color"],
    "precisionVsSpeed": ["view", "layout.options.forceatlas2barnes[0].value"],
    "gravity": ["view", "layout.options.forceatlas2barnes[1].value"],
    "scalingRatio": ["view", "layout.options.forceatlas2barnes[2].value"],
    "edgeInfluence": ["view", "layout.options.forceatlas2barnes[3].value"],
    "strongGravity": ["view", "layout.options.forceatlas2barnes[4].value"],
    "dissuadeHubs": ["view", "layout.options.forceatlas2barnes[5].value"],
    "linLog": ["view", "layout.options.forceatlas2barnes[6].value"],
    "lockedX": ["view", "layout.options.forceatlas2barnes[7].value"],
    "lockedY": ["view", "layout.options.forceatlas2barnes[8].value"],
    "lockedR": ["view", "layout.options.forceatlas2barnes[9].value"]
  };
  function updateSetting(name, val) {
    console.debug("updating setting called", { G_API_SETTINGS, name, val });
    if (name === "neighbhorhoodHighlight" || name === "neighbhorhoodHighlightHops") {
      const replacement = name.replace("neighbhorhood", "neighborhood");
      console.warn(`Setting "${name}" is deprecated; use "${replacement}" instead.`);
    }
    if (G_API_SETTINGS[name] === void 0) {
      throw new Error(`Property "${name}" is not a valid setting, available are: ${Object.keys(G_API_SETTINGS).join(", ")}`);
    }
    const [modelType, path] = G_API_SETTINGS[name];
    const value = (0, import_falcor_json_graph.$value)(path, (0, import_falcor_json_graph.$atom)(val, { $timestamp: Date.now() }));
    return makeSetter(modelType, value);
  }
  chainList.updateSetting = updateSetting;
  function updateZoom(level) {
    return updateSetting("zoom", level);
  }
  chainList.updateZoom = updateZoom;
  function selectionUpdates(g, { withColumns = false, pageSize = 1e3 } = {}) {
    if (!(g.subscriptionAPIVersion >= 1)) {
      return throwError(() => new Error("selectionUpdates is not available the currently embedded graphistry viz."));
    }
    const { contentWindow } = g.iFrame;
    const { targetOrigin = "*" } = g;
    const selectionPath = ".selection.labels";
    return g.selectionStream || (g.selectionStream = merge(of("Initialize selectionUpdates stream"), frameReboots(g)).pipe(tap(() => {
      console.debug("postMessage subscription", "@client-api.selectionUpdates");
      contentWindow.postMessage({ type: "graphistry-subscribe", agent: "graphistryjs", path: selectionPath, options: { pageSize, withColumns } }, targetOrigin);
    }), finalize(() => {
      console.debug("postMessage unsubscribe", "@client-api.selectionUpdates");
      contentWindow.postMessage({ type: "graphistry-unsubscribe", agent: "graphistryjs", path: selectionPath }, targetOrigin);
    }), switchMap(() => frameMessages(contentWindow, g.expectedOrigin).pipe(filter((o) => o && o.type === "graphistry-sub-update" && o.path === selectionPath), map((o) => o.data), distinctUntilChanged(({ point: prevPoint, edge: prevEdge }, { point: currPoint, edge: currEdge }) => prevPoint.length === currPoint.length && prevEdge.length === currEdge.length && prevPoint.every((val, index) => val === currPoint[index]) && prevEdge.every((val, index) => val === currEdge[index])), shareReplay({ bufferSize: 1, refCount: true })))));
  }
  function subscribeSelections({ onChange, g }) {
    return selectionUpdates(g).subscribe({ next: onChange });
  }
  function labelUpdates(g = {}) {
    const LABELS_PATH = ".labels";
    var src;
    if (!(g.subscriptionAPIVersion >= 1)) {
      console.debug("Using legacy source, version:", g.subscriptionAPIVersion, "@client-api.labelUpdates");
      src = frameMessages(g.iFrame && g.iFrame.contentWindow, g.expectedOrigin).pipe(filter((o) => o && o.type === "labels-update"), shareReplay({ bufferSize: 1, refCount: true }));
    } else {
      const { contentWindow } = g.iFrame;
      const { targetOrigin = "*" } = g;
      src = merge(of("value"), frameReboots(g)).pipe(tap(() => {
        console.debug("postMessage subscription", "@client-api.labelUpdates");
        contentWindow.postMessage({ type: "graphistry-subscribe", agent: "graphistryjs", path: LABELS_PATH }, targetOrigin);
      }), finalize(() => {
        console.debug("postMessage subscription", "@client-api.labelUpdates");
        contentWindow.postMessage({ type: "graphistry-unsubscribe", agent: "graphistryjs", path: LABELS_PATH }, targetOrigin);
      }), switchMap(() => frameMessages(contentWindow, g.expectedOrigin).pipe(filter((o) => o && o.type === "graphistry-sub-update" && o.path === LABELS_PATH), map((o) => o.data))), shareReplay({ bufferSize: 1, refCount: true }));
    }
    return g.labelsStream || (g.labelsStream = src.pipe(scan((memo, { labels, simulating, semanticZoomLevel }) => {
      labels = labels || [];
      const updates = [], newSources = [];
      const labelsById = /* @__PURE__ */ Object.create(null);
      const nextSources = /* @__PURE__ */ Object.create(null);
      const { sources, prevLabelsById } = memo;
      let idx = -1, len = labels.length, label;
      while (++idx < len) {
        let source;
        label = labels[idx];
        const { id } = label;
        if (id in sources) {
          source = sources[id];
          delete sources[id];
          if (memo.simulating !== simulating || memo.semanticZoomLevel !== semanticZoomLevel || !(0, import_shallowequal.default)(prevLabelsById[id], label)) {
            updates.push(__spreadProps(__spreadValues({}, label), { simulating, semanticZoomLevel, tag: "updated" }));
          }
        } else {
          newSources.push(source = new ReplaySubject(1));
          updates.push(__spreadProps(__spreadValues({}, label), { simulating, semanticZoomLevel, tag: "added" }));
          source.key = id;
        }
        labelsById[id] = label;
        nextSources[id] = source;
      }
      for (const id in sources) {
        sources[id].complete();
      }
      idx = -1;
      len = updates.length;
      while (++idx < len) {
        label = updates[idx];
        nextSources[label.id].next(label);
      }
      return {
        newSources,
        simulating,
        semanticZoomLevel,
        sources: nextSources,
        prevLabelsById: labelsById
      };
    }, {
      newSources: [],
      sources: /* @__PURE__ */ Object.create(null),
      prevLabelsById: /* @__PURE__ */ Object.create(null)
    }), mergeMap(({ newSources }) => newSources)));
  }
  function subscribeLabels({ onChange, onExit, onError, g }) {
    return labelUpdates(g).pipe(mergeMap((group) => {
      return group.pipe(tap((event) => onChange && onChange(event)), takeLast(1), tap((event) => onExit && onExit(event)));
    })).subscribe({ error: onError });
  }
  function playUpdates(g) {
    if (!(g.subscriptionAPIVersion >= 1)) {
      return throwError(() => new Error("playUpdates is not available the currently embedded graphistry viz."));
    }
    const { contentWindow } = g.iFrame;
    const { targetOrigin = "*" } = g;
    const selectionPath = ".labels";
    return merge(of("Initialize playUpdates stream"), frameReboots(g)).pipe(tap(() => {
      console.debug("postMessage subscription", "@client-api.playUpdate");
      contentWindow.postMessage({ type: "graphistry-subscribe", agent: "graphistryjs", path: selectionPath }, targetOrigin);
    }), finalize(() => {
      console.debug("postMessage unsubscribe", "@client-api.playUpdate");
      contentWindow.postMessage({ type: "graphistry-unsubscribe", agent: "graphistryjs", path: selectionPath }, targetOrigin);
    }), switchMap(() => frameMessages(contentWindow, g.expectedOrigin).pipe(filter((o) => o && o.type === "graphistry-sub-update" && o.path === selectionPath), map((o) => o.data), pairwise(), filter(([{ simulating: prevSim }, { simulating: currSim }]) => prevSim && !currSim), shareReplay({ bufferSize: 1, refCount: true }))));
  }
  function isFromFrame(event, frameWindow) {
    return isAllowedFrameEvent(event, frameWindow);
  }
  function frameOrigin(origin) {
    return origin && origin !== "null" ? origin : "*";
  }
  function initWorkbooks({ cache, cache2 }) {
    const value = cache || cache2 || null;
    const graph = value && (value.jsonGraph || value);
    const ids = Object.keys(graph && graph.workbooksById || {}).sort();
    return ids.length ? ids.join(",") : JSON.stringify(value);
  }
  function initView({ cache, cache2 }) {
    const value = cache || cache2 || null;
    const graph = value && (value.jsonGraph || value);
    const workbooksById = graph && graph.workbooksById || {};
    const ids = Object.keys(workbooksById);
    const open = graph && graph.workbooks && graph.workbooks.open;
    const openRef = open && open.value;
    const workbookId = Array.isArray(openRef) && openRef[1] || (ids.length === 1 ? ids[0] : null);
    const current = workbookId && workbooksById[workbookId] && workbooksById[workbookId].views && workbooksById[workbookId].views.current;
    const currentRef = current && current.value;
    if (current && current.$type === "ref" && Array.isArray(currentRef)) {
      return currentRef[currentRef.length - 1];
    }
    return current && current.id;
  }
  function frameMessages(frameWindow, expectedOrigin) {
    return fromEvent(window, "message").pipe(filter((event) => isAllowedFrameEvent(event, frameWindow, expectedOrigin)), map((event) => event.data));
  }
  function distinctInitStates() {
    return (source) => source.pipe(scan((previous, value) => {
      const transition = advanceInitState(previous && previous.state, value);
      return __spreadProps(__spreadValues({}, transition), { value });
    }, null), filter(({ emit }) => emit), map(({ value }) => value));
  }
  function frameReboots(g) {
    const { iFrame } = g;
    if (!iFrame || !iFrame.addEventListener) {
      return of();
    }
    const { contentWindow } = iFrame;
    return fromEvent(iFrame, "load").pipe(switchMap(() => frameMessages(contentWindow, g.expectedOrigin).pipe(filter((data) => data && data.type === "init"), take(1))));
  }
  function hardenEmitter(emitter, frameWindow, expectedOrigin) {
    const { source } = emitter;
    const deliver = emitter.onPostMessage;
    const onPostMessage = (event) => {
      if (event && event.source === frameWindow && (!expectedOrigin || event.origin === expectedOrigin) && event.data && typeof event.data.type === "string") {
        deliver(event);
      }
    };
    source.removeEventListener("message", deliver);
    source.addEventListener("message", onPostMessage);
    emitter.removeListener = function(eventName, handler) {
      const handlers = this.listeners && this.listeners[eventName];
      if (!handlers) {
        return;
      }
      const index = handlers.indexOf(handler);
      if (index !== -1) {
        handlers.splice(index, 1);
      }
      if (handlers.length === 0) {
        delete this.listeners[eventName];
      }
    };
    const dispose = emitter.dispose;
    emitter.dispose = function() {
      source.removeEventListener("message", onPostMessage);
      dispose.call(this);
    };
    return emitter;
  }
  var GraphistryState = class {
    constructor(subscriptionAPIVersion, iFrame, models, result, targetOrigin = "*", expectedOrigin) {
      this.subscriptionAPIVersion = subscriptionAPIVersion;
      this._iFrame = iFrame;
      this._models = models;
      this.result = result;
      this.targetOrigin = targetOrigin;
      this.expectedOrigin = expectedOrigin;
    }
    clone() {
      return new GraphistryState(this.subscriptionAPIVersion, this.iFrame, this.models, this.result, this.targetOrigin, this.expectedOrigin);
    }
    get iFrame() {
      return this._iFrame;
    }
    get models() {
      return this._models;
    }
    get workbook() {
      return this.models.workbook;
    }
    get view() {
      return this.models.view;
    }
    updateStateWithResult(result) {
      const clone = this.clone();
      clone.result = result;
      return clone;
    }
  };
  function wrapCallback(obs, pipeable, withCB = false) {
    return function(...args) {
      var val;
      const cb = withCB && args.length && args[args.length - 1] instanceof Function ? args.pop() : function(err) {
        if (err) {
          console.error("Graphistry API command failed", err);
        }
      };
      return obs.pipe(take(1), pipeable(...args)).subscribe((x) => {
        val = x;
      }, (e) => cb(e), () => {
        cb(null, val);
      });
    };
  }
  function aliasLegacyToplevels(o) {
    o.do = function(f) {
      const out = this.pipe(tap(f));
      return aliasLegacyToplevels(out);
    };
    o.map = function(f) {
      const out = this.pipe(map(f));
      return aliasLegacyToplevels(out);
    };
    o.switchMap = function(f) {
      const out = this.pipe(switchMap(f));
      return aliasLegacyToplevels(out);
    };
    return o;
  }
  function addCallbacks(obs, target) {
    if (!target) {
      target = obs;
    }
    Object.keys(chainList).forEach((key) => {
      target[key] = wrapCallback(obs, chainList[key]);
      target[key + "CB"] = wrapCallback(obs, chainList[key], true);
    });
    target.labelUpdates = labelUpdates;
    target.subscribeLabels = subscribeLabels;
    target.selectionUpdates = selectionUpdates;
    target.playUpdates = playUpdates;
    return target;
  }
  function graphistryJS(iFrame, { expectedOrigin: expectedOriginOption } = {}) {
    if (!iFrame) {
      throw new Error("No iframe provided to Graphistry");
    }
    if (expectedOriginOption !== void 0 && (typeof expectedOriginOption !== "string" || !expectedOriginOption || expectedOriginOption === "*")) {
      throw new Error("expectedOrigin must be a non-empty, specific origin");
    }
    let learnedOrigin = expectedOriginOption;
    console.debug("init graphistryJS: modified", { iFrame, fromEvent, updateSetting, ajax });
    let frameGeneration = 0;
    const flow = fromEvent(iFrame, "load").pipe(tap(() => {
      frameGeneration += 1;
    }), tap((v) => {
      console.debug("Starting iframe protocol listen flow: Load trigger"), v;
    }), map(() => iFrame), startWith(iFrame), tap((v) => {
      console.debug("Starting iframe protocol listen flow: v", v);
    }), filter((target) => target && target.contentWindow && target.contentWindow.postMessage), map((target) => target.contentWindow), tap((target) => {
      console.info(`Graphistry API: connecting to client`, target);
      target.postMessage({ type: "ready", agent: "graphistryjs", subscriptionAPIVersion: CLIENT_SUBSCRIPTION_API_VERSION }, "*");
    }), switchMap((target) => fromEvent(window, "message").pipe(tap((v) => {
      console.debug("Starting iframe protocol listen flow: Message", v);
    }), filter((event) => isFromFrame(event, target) && event.data.type === "init" && (learnedOrigin === void 0 || event.origin === learnedOrigin)), map(({ data: { cache, subscriptionAPIVersion }, cache: cache2, origin }) => {
      if (learnedOrigin === void 0)
        learnedOrigin = origin;
      return {
        target,
        frameGeneration,
        cacheSignature: JSON.stringify(cache || cache2 || null),
        expectedOrigin: learnedOrigin,
        targetOrigin: frameOrigin(origin),
        cache,
        cache2,
        subscriptionAPIVersion,
        workbooks: initWorkbooks({ cache, cache2 }),
        view: initView({ cache, cache2 })
      };
    }), tap(({ targetOrigin }) => {
      target.postMessage({ type: "graphistry-init-ack", agent: "graphistryjs", subscriptionAPIVersion: CLIENT_SUBSCRIPTION_API_VERSION }, targetOrigin);
      console.debug("Starting iframe protocol listen flow: Got type: init and sent graphistry-init-ack", { targetOrigin });
    }))), distinctInitStates(), switchMap(({ target, expectedOrigin, targetOrigin, cache, cache2, subscriptionAPIVersion }) => {
      console.debug("Graphistry API: init filter passed 2, handling", { target, cache, cache2, subscriptionAPIVersion });
      if (!subscriptionAPIVersion) {
        console.error("Viz is using a previous version of the subscription API. Downgrade for labelUpdates.");
      }
      const model = new import_falcor_model_rxjs.Model({
        cache: cache || cache2 || {},
        recycleJSON: true,
        allowFromWhenceYouCame: true
      });
      console.debug("Graphistry API: model created", model);
      const source = new import_falcor_socket_datasource.PostMessageDataSource(window, target, model, targetOrigin);
      hardenEmitter(source.emitter, target, expectedOrigin);
      model._source = source;
      console.debug("Graphistry API: model source created", model._source);
      return new Observable((subscriber) => {
        console.debug("Graphistry API: New observable", { target, cache, cache2 });
        const sub = model.get(`workbooks.open.views.current.id`).subscribe((result) => {
          console.debug("client new observable next", result);
          subscriber.next(result);
        }, (error) => {
          const detail = error && error.message || JSON.stringify(error);
          subscriber.error(Object.assign(new Error(`iframe model initialization error: ${detail}`), { error }));
        }, () => {
          console.debug("PostMessageDataSource: initial read complete");
        });
        return () => {
          console.debug("client observable unsub; disposing data source");
          sub.unsubscribe();
          source.emitter.dispose();
        };
      }).pipe(tap((v) => {
        console.debug("Starting iframe protocol obs tap", v);
      }), map((_a) => {
        var _b = _a, { json } = _b, rest = __objRest(_b, ["json"]);
        console.debug("got postMessage model hit", json, rest);
        const workbook = model.deref(json.workbooks.open);
        const view = model.deref(json.workbooks.open.views.current);
        console.debug(`PostMessageDataSource: connected to client`, { workbook, view });
        return { workbook, view };
      }), tap((v) => {
        console.debug("Starting iframe protocol obs tap2", v);
      }), map(({ workbook, view }) => new GraphistryState(subscriptionAPIVersion, iFrame, { model, view, workbook }, void 0, targetOrigin, expectedOrigin)), tap((result) => {
        console.info(`Graphistry API: connected to client`, result);
      }));
    }), retryWhen((errors) => {
      return errors.pipe(tap((e) => {
        console.error("Graphistry API: retrying2 get e", e);
      }), delay(1e3), tap((v) => {
        console.debug("Graphistry API: retrying2 get v", v);
      }));
    }), tap((result) => {
      console.debug(`Graphistry API (pre-replay): connected to client`, result);
    }));
    const resubscribable = flow.pipe(shareReplay({ bufferSize: 1, refCount: true }), tap((result) => {
      console.debug(`Graphistry API (replay): connected to client`, result);
    }));
    const flowEnriched = resubscribable.pipe(map((g) => addCallbacks(resubscribable, g)));
    addCallbacks(flowEnriched);
    aliasLegacyToplevels(flowEnriched);
    return flowEnriched;
  }
  var GraphistryJS = graphistryJS;
  (function() {
    try {
      window.GraphistryJS = graphistryJS;
    } catch (e) {
    }
  })();
  return __toCommonJS(src_exports);
})();
/*!
 * 
 * Copyright 2015 Netflix, Inc
 * 
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 * 
 * http://www.apache.org/licenses/LICENSE-2.0
 * 
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express
 * or implied. See the License for the specific language governing
 * permissions and limitations under the License.
 */
//# sourceMappingURL=index.full.iife.js.map
