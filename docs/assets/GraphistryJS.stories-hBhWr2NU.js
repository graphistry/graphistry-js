import{I as E,Z as h,E as A,l as Ge,s as Re,i as Ue,o as Le,p as pe,h as de,d as Q,f as Ne,v as Be,X as w,G as me,m as De,u as Ve,g as Ye,j as He,t as qe,z as Xe,P as ze,q as se}from"./index.full.esm.min-cIGZWaqi.js";import{r as p,e as l}from"./iframe-BYjhKh3I.js";import"./preload-helper-PPVm8Dsz.js";var K=function(e,r){return K=Object.setPrototypeOf||{__proto__:[]}instanceof Array&&function(t,n){t.__proto__=n}||function(t,n){for(var s in n)Object.prototype.hasOwnProperty.call(n,s)&&(t[s]=n[s])},K(e,r)};function O(e,r){if(typeof r!="function"&&r!==null)throw new TypeError("Class extends value "+String(r)+" is not a constructor or null");K(e,r);function t(){this.constructor=e}e.prototype=r===null?Object.create(r):(t.prototype=r.prototype,new t)}function Ke(e,r,t,n){function s(a){return a instanceof t?a:new t(function(i){i(a)})}return new(t||(t=Promise))(function(a,i){function c(u){try{o(n.next(u))}catch(m){i(m)}}function f(u){try{o(n.throw(u))}catch(m){i(m)}}function o(u){u.done?a(u.value):s(u.value).then(c,f)}o((n=n.apply(e,r||[])).next())})}function ge(e,r){var t={label:0,sent:function(){if(a[0]&1)throw a[1];return a[1]},trys:[],ops:[]},n,s,a,i=Object.create((typeof Iterator=="function"?Iterator:Object).prototype);return i.next=c(0),i.throw=c(1),i.return=c(2),typeof Symbol=="function"&&(i[Symbol.iterator]=function(){return this}),i;function c(o){return function(u){return f([o,u])}}function f(o){if(n)throw new TypeError("Generator is already executing.");for(;i&&(i=0,o[0]&&(t=0)),t;)try{if(n=1,s&&(a=o[0]&2?s.return:o[0]?s.throw||((a=s.return)&&a.call(s),0):s.next)&&!(a=a.call(s,o[1])).done)return a;switch(s=0,a&&(o=[o[0]&2,a.value]),o[0]){case 0:case 1:a=o;break;case 4:return t.label++,{value:o[1],done:!1};case 5:t.label++,s=o[1],o=[0];continue;case 7:o=t.ops.pop(),t.trys.pop();continue;default:if(a=t.trys,!(a=a.length>0&&a[a.length-1])&&(o[0]===6||o[0]===2)){t=0;continue}if(o[0]===3&&(!a||o[1]>a[0]&&o[1]<a[3])){t.label=o[1];break}if(o[0]===6&&t.label<a[1]){t.label=a[1],a=o;break}if(a&&t.label<a[2]){t.label=a[2],t.ops.push(o);break}a[2]&&t.ops.pop(),t.trys.pop();continue}o=r.call(e,t)}catch(u){o=[6,u],s=0}finally{n=a=0}if(o[0]&5)throw o[1];return{value:o[0]?o[1]:void 0,done:!0}}}function J(e){var r=typeof Symbol=="function"&&Symbol.iterator,t=r&&e[r],n=0;if(t)return t.call(e);if(e&&typeof e.length=="number")return{next:function(){return e&&n>=e.length&&(e=void 0),{value:e&&e[n++],done:!e}}};throw new TypeError(r?"Object is not iterable.":"Symbol.iterator is not defined.")}function C(e,r){var t=typeof Symbol=="function"&&e[Symbol.iterator];if(!t)return e;var n=t.call(e),s,a=[],i;try{for(;(r===void 0||r-- >0)&&!(s=n.next()).done;)a.push(s.value)}catch(c){i={error:c}}finally{try{s&&!s.done&&(t=n.return)&&t.call(n)}finally{if(i)throw i.error}}return a}function j(e,r,t){if(t||arguments.length===2)for(var n=0,s=r.length,a;n<s;n++)(a||!(n in r))&&(a||(a=Array.prototype.slice.call(r,0,n)),a[n]=r[n]);return e.concat(a||Array.prototype.slice.call(r))}function k(e){return this instanceof k?(this.v=e,this):new k(e)}function We(e,r,t){if(!Symbol.asyncIterator)throw new TypeError("Symbol.asyncIterator is not defined.");var n=t.apply(e,r||[]),s,a=[];return s=Object.create((typeof AsyncIterator=="function"?AsyncIterator:Object).prototype),c("next"),c("throw"),c("return",i),s[Symbol.asyncIterator]=function(){return this},s;function i(d){return function(b){return Promise.resolve(b).then(d,m)}}function c(d,b){n[d]&&(s[d]=function(g){return new Promise(function(S,Fe){a.push([d,g,S,Fe])>1||f(d,g)})},b&&(s[d]=b(s[d])))}function f(d,b){try{o(n[d](b))}catch(g){v(a[0][3],g)}}function o(d){d.value instanceof k?Promise.resolve(d.value.v).then(u,m):v(a[0][2],d)}function u(d){f("next",d)}function m(d){f("throw",d)}function v(d,b){d(b),a.shift(),a.length&&f(a[0][0],a[0][1])}}function Ze(e){if(!Symbol.asyncIterator)throw new TypeError("Symbol.asyncIterator is not defined.");var r=e[Symbol.asyncIterator],t;return r?r.call(e):(e=typeof J=="function"?J(e):e[Symbol.iterator](),t={},n("next"),n("throw"),n("return"),t[Symbol.asyncIterator]=function(){return this},t);function n(a){t[a]=e[a]&&function(i){return new Promise(function(c,f){i=e[a](i),s(c,f,i.done,i.value)})}}function s(a,i,c,f){Promise.resolve(f).then(function(o){a({value:o,done:c})},i)}}function y(e){return typeof e=="function"}function Qe(e){var r=function(n){Error.call(n),n.stack=new Error().stack},t=e(r);return t.prototype=Object.create(Error.prototype),t.prototype.constructor=t,t}var X=Qe(function(e){return function(t){e(this),this.message=t?t.length+` errors occurred during unsubscription:
`+t.map(function(n,s){return s+1+") "+n.toString()}).join(`
  `):"",this.name="UnsubscriptionError",this.errors=t}});function W(e,r){if(e){var t=e.indexOf(r);0<=t&&e.splice(t,1)}}var V=(function(){function e(r){this.initialTeardown=r,this.closed=!1,this._parentage=null,this._finalizers=null}return e.prototype.unsubscribe=function(){var r,t,n,s,a;if(!this.closed){this.closed=!0;var i=this._parentage;if(i)if(this._parentage=null,Array.isArray(i))try{for(var c=J(i),f=c.next();!f.done;f=c.next()){var o=f.value;o.remove(this)}}catch(g){r={error:g}}finally{try{f&&!f.done&&(t=c.return)&&t.call(c)}finally{if(r)throw r.error}}else i.remove(this);var u=this.initialTeardown;if(y(u))try{u()}catch(g){a=g instanceof X?g.errors:[g]}var m=this._finalizers;if(m){this._finalizers=null;try{for(var v=J(m),d=v.next();!d.done;d=v.next()){var b=d.value;try{ae(b)}catch(g){a=a??[],g instanceof X?a=j(j([],C(a)),C(g.errors)):a.push(g)}}}catch(g){n={error:g}}finally{try{d&&!d.done&&(s=v.return)&&s.call(v)}finally{if(n)throw n.error}}}if(a)throw new X(a)}},e.prototype.add=function(r){var t;if(r&&r!==this)if(this.closed)ae(r);else{if(r instanceof e){if(r.closed||r._hasParent(this))return;r._addParent(this)}(this._finalizers=(t=this._finalizers)!==null&&t!==void 0?t:[]).push(r)}},e.prototype._hasParent=function(r){var t=this._parentage;return t===r||Array.isArray(t)&&t.includes(r)},e.prototype._addParent=function(r){var t=this._parentage;this._parentage=Array.isArray(t)?(t.push(r),t):t?[t,r]:r},e.prototype._removeParent=function(r){var t=this._parentage;t===r?this._parentage=null:Array.isArray(t)&&W(t,r)},e.prototype.remove=function(r){var t=this._finalizers;t&&W(t,r),r instanceof e&&r._removeParent(this)},e.EMPTY=(function(){var r=new e;return r.closed=!0,r})(),e})();V.EMPTY;function he(e){return e instanceof V||e&&"closed"in e&&y(e.remove)&&y(e.add)&&y(e.unsubscribe)}function ae(e){y(e)?e():e.unsubscribe()}var er={Promise:void 0},rr={setTimeout:function(e,r){for(var t=[],n=2;n<arguments.length;n++)t[n-2]=arguments[n];return setTimeout.apply(void 0,j([e,r],C(t)))},clearTimeout:function(e){return clearTimeout(e)},delegate:void 0};function ye(e){rr.setTimeout(function(){throw e})}function ie(){}function tr(e){e()}var ee=(function(e){O(r,e);function r(t){var n=e.call(this)||this;return n.isStopped=!1,t?(n.destination=t,he(t)&&t.add(n)):n.destination=ar,n}return r.create=function(t,n,s){return new Z(t,n,s)},r.prototype.next=function(t){this.isStopped||this._next(t)},r.prototype.error=function(t){this.isStopped||(this.isStopped=!0,this._error(t))},r.prototype.complete=function(){this.isStopped||(this.isStopped=!0,this._complete())},r.prototype.unsubscribe=function(){this.closed||(this.isStopped=!0,e.prototype.unsubscribe.call(this),this.destination=null)},r.prototype._next=function(t){this.destination.next(t)},r.prototype._error=function(t){try{this.destination.error(t)}finally{this.unsubscribe()}},r.prototype._complete=function(){try{this.destination.complete()}finally{this.unsubscribe()}},r})(V),nr=(function(){function e(r){this.partialObserver=r}return e.prototype.next=function(r){var t=this.partialObserver;if(t.next)try{t.next(r)}catch(n){T(n)}},e.prototype.error=function(r){var t=this.partialObserver;if(t.error)try{t.error(r)}catch(n){T(n)}else T(r)},e.prototype.complete=function(){var r=this.partialObserver;if(r.complete)try{r.complete()}catch(t){T(t)}},e})(),Z=(function(e){O(r,e);function r(t,n,s){var a=e.call(this)||this,i;return y(t)||!t?i={next:t??void 0,error:n??void 0,complete:s??void 0}:i=t,a.destination=new nr(i),a}return r})(ee);function T(e){ye(e)}function sr(e){throw e}var ar={closed:!0,next:ie,error:sr,complete:ie},re=(function(){return typeof Symbol=="function"&&Symbol.observable||"@@observable"})();function te(e){return e}function ir(e){return e.length===0?te:e.length===1?e[0]:function(t){return e.reduce(function(n,s){return s(n)},t)}}var I=(function(){function e(r){r&&(this._subscribe=r)}return e.prototype.lift=function(r){var t=new e;return t.source=this,t.operator=r,t},e.prototype.subscribe=function(r,t,n){var s=this,a=cr(r)?r:new Z(r,t,n);return tr(function(){var i=s,c=i.operator,f=i.source;a.add(c?c.call(a,f):f?s._subscribe(a):s._trySubscribe(a))}),a},e.prototype._trySubscribe=function(r){try{return this._subscribe(r)}catch(t){r.error(t)}},e.prototype.forEach=function(r,t){var n=this;return t=oe(t),new t(function(s,a){var i=new Z({next:function(c){try{r(c)}catch(f){a(f),i.unsubscribe()}},error:a,complete:s});n.subscribe(i)})},e.prototype._subscribe=function(r){var t;return(t=this.source)===null||t===void 0?void 0:t.subscribe(r)},e.prototype[re]=function(){return this},e.prototype.pipe=function(){for(var r=[],t=0;t<arguments.length;t++)r[t]=arguments[t];return ir(r)(this)},e.prototype.toPromise=function(r){var t=this;return r=oe(r),new r(function(n,s){var a;t.subscribe(function(i){return a=i},function(i){return s(i)},function(){return n(a)})})},e.create=function(r){return new e(r)},e})();function oe(e){var r;return(r=e??er.Promise)!==null&&r!==void 0?r:Promise}function or(e){return e&&y(e.next)&&y(e.error)&&y(e.complete)}function cr(e){return e&&e instanceof ee||or(e)&&he(e)}function ur(e){return y(e?.lift)}function Y(e){return function(r){if(ur(r))return r.lift(function(t){try{return e(t,this)}catch(n){this.error(n)}});throw new TypeError("Unable to lift unknown Observable type")}}function H(e,r,t,n,s){return new lr(e,r,t,n,s)}var lr=(function(e){O(r,e);function r(t,n,s,a,i,c){var f=e.call(this,t)||this;return f.onFinalize=i,f.shouldUnsubscribe=c,f._next=n?function(o){try{n(o)}catch(u){t.error(u)}}:e.prototype._next,f._error=a?function(o){try{a(o)}catch(u){t.error(u)}finally{this.unsubscribe()}}:e.prototype._error,f._complete=s?function(){try{s()}catch(o){t.error(o)}finally{this.unsubscribe()}}:e.prototype._complete,f}return r.prototype.unsubscribe=function(){var t;if(!this.shouldUnsubscribe||this.shouldUnsubscribe()){var n=this.closed;e.prototype.unsubscribe.call(this),!n&&((t=this.onFinalize)===null||t===void 0||t.call(this))}},r})(ee),fr={now:function(){return Date.now()}},pr=(function(e){O(r,e);function r(t,n){return e.call(this)||this}return r.prototype.schedule=function(t,n){return this},r})(V),ce={setInterval:function(e,r){for(var t=[],n=2;n<arguments.length;n++)t[n-2]=arguments[n];return setInterval.apply(void 0,j([e,r],C(t)))},clearInterval:function(e){return clearInterval(e)},delegate:void 0},dr=(function(e){O(r,e);function r(t,n){var s=e.call(this,t,n)||this;return s.scheduler=t,s.work=n,s.pending=!1,s}return r.prototype.schedule=function(t,n){var s;if(n===void 0&&(n=0),this.closed)return this;this.state=t;var a=this.id,i=this.scheduler;return a!=null&&(this.id=this.recycleAsyncId(i,a,n)),this.pending=!0,this.delay=n,this.id=(s=this.id)!==null&&s!==void 0?s:this.requestAsyncId(i,this.id,n),this},r.prototype.requestAsyncId=function(t,n,s){return s===void 0&&(s=0),ce.setInterval(t.flush.bind(t,this),s)},r.prototype.recycleAsyncId=function(t,n,s){if(s===void 0&&(s=0),s!=null&&this.delay===s&&this.pending===!1)return n;n!=null&&ce.clearInterval(n)},r.prototype.execute=function(t,n){if(this.closed)return new Error("executing a cancelled action");this.pending=!1;var s=this._execute(t,n);if(s)return s;this.pending===!1&&this.id!=null&&(this.id=this.recycleAsyncId(this.scheduler,this.id,null))},r.prototype._execute=function(t,n){var s=!1,a;try{this.work(t)}catch(i){s=!0,a=i||new Error("Scheduled action threw falsy error")}if(s)return this.unsubscribe(),a},r.prototype.unsubscribe=function(){if(!this.closed){var t=this,n=t.id,s=t.scheduler,a=s.actions;this.work=this.state=this.scheduler=null,this.pending=!1,W(a,this),n!=null&&(this.id=this.recycleAsyncId(s,n,null)),this.delay=null,e.prototype.unsubscribe.call(this)}},r})(pr),ue=(function(){function e(r,t){t===void 0&&(t=e.now),this.schedulerActionCtor=r,this.now=t}return e.prototype.schedule=function(r,t,n){return t===void 0&&(t=0),new this.schedulerActionCtor(this,r).schedule(n,t)},e.now=fr.now,e})(),mr=(function(e){O(r,e);function r(t,n){n===void 0&&(n=ue.now);var s=e.call(this,t,n)||this;return s.actions=[],s._active=!1,s}return r.prototype.flush=function(t){var n=this.actions;if(this._active){n.push(t);return}var s;this._active=!0;do if(s=t.execute(t.state,t.delay))break;while(t=n.shift());if(this._active=!1,s){for(;t=n.shift();)t.unsubscribe();throw s}},r})(ue),be=new mr(dr),gr=be;function ve(e){return e&&y(e.schedule)}function Se(e){return e[e.length-1]}function hr(e){return y(Se(e))?e.pop():void 0}function yr(e){return ve(Se(e))?e.pop():void 0}var Ee=(function(e){return e&&typeof e.length=="number"&&typeof e!="function"});function Ie(e){return y(e?.then)}function we(e){return y(e[re])}function xe(e){return Symbol.asyncIterator&&y(e?.[Symbol.asyncIterator])}function Me(e){return new TypeError("You provided "+(e!==null&&typeof e=="object"?"an invalid object":"'"+e+"'")+" where a stream was expected. You can provide an Observable, Promise, ReadableStream, Array, AsyncIterable, or Iterable.")}function br(){return typeof Symbol!="function"||!Symbol.iterator?"@@iterator":Symbol.iterator}var Ae=br();function Pe(e){return y(e?.[Ae])}function ke(e){return We(this,arguments,function(){var t,n,s,a;return ge(this,function(i){switch(i.label){case 0:t=e.getReader(),i.label=1;case 1:i.trys.push([1,,9,10]),i.label=2;case 2:return[4,k(t.read())];case 3:return n=i.sent(),s=n.value,a=n.done,a?[4,k(void 0)]:[3,5];case 4:return[2,i.sent()];case 5:return[4,k(s)];case 6:return[4,i.sent()];case 7:return i.sent(),[3,2];case 8:return[3,10];case 9:return t.releaseLock(),[7];case 10:return[2]}})})}function Oe(e){return y(e?.getReader)}function ne(e){if(e instanceof I)return e;if(e!=null){if(we(e))return vr(e);if(Ee(e))return Sr(e);if(Ie(e))return Er(e);if(xe(e))return Je(e);if(Pe(e))return Ir(e);if(Oe(e))return wr(e)}throw Me(e)}function vr(e){return new I(function(r){var t=e[re]();if(y(t.subscribe))return t.subscribe(r);throw new TypeError("Provided object does not correctly implement Symbol.observable")})}function Sr(e){return new I(function(r){for(var t=0;t<e.length&&!r.closed;t++)r.next(e[t]);r.complete()})}function Er(e){return new I(function(r){e.then(function(t){r.closed||(r.next(t),r.complete())},function(t){return r.error(t)}).then(null,ye)})}function Ir(e){return new I(function(r){var t,n;try{for(var s=J(e),a=s.next();!a.done;a=s.next()){var i=a.value;if(r.next(i),r.closed)return}}catch(c){t={error:c}}finally{try{a&&!a.done&&(n=s.return)&&n.call(s)}finally{if(t)throw t.error}}r.complete()})}function Je(e){return new I(function(r){xr(e,r).catch(function(t){return r.error(t)})})}function wr(e){return Je(ke(e))}function xr(e,r){var t,n,s,a;return Ke(this,void 0,void 0,function(){var i,c;return ge(this,function(f){switch(f.label){case 0:f.trys.push([0,5,6,11]),t=Ze(e),f.label=1;case 1:return[4,t.next()];case 2:if(n=f.sent(),!!n.done)return[3,4];if(i=n.value,r.next(i),r.closed)return[2];f.label=3;case 3:return[3,1];case 4:return[3,11];case 5:return c=f.sent(),s={error:c},[3,11];case 6:return f.trys.push([6,,9,10]),n&&!n.done&&(a=t.return)?[4,a.call(t)]:[3,8];case 7:f.sent(),f.label=8;case 8:return[3,10];case 9:if(s)throw s.error;return[7];case 10:return[7];case 11:return r.complete(),[2]}})})}function M(e,r,t,n,s){n===void 0&&(n=0),s===void 0&&(s=!1);var a=r.schedule(function(){t(),s?e.add(this.schedule(null,n)):this.unsubscribe()},n);if(e.add(a),!s)return a}function Ce(e,r){return r===void 0&&(r=0),Y(function(t,n){t.subscribe(H(n,function(s){return M(n,e,function(){return n.next(s)},r)},function(){return M(n,e,function(){return n.complete()},r)},function(s){return M(n,e,function(){return n.error(s)},r)}))})}function je(e,r){return r===void 0&&(r=0),Y(function(t,n){n.add(e.schedule(function(){return t.subscribe(n)},r))})}function Mr(e,r){return ne(e).pipe(je(r),Ce(r))}function Ar(e,r){return ne(e).pipe(je(r),Ce(r))}function Pr(e,r){return new I(function(t){var n=0;return r.schedule(function(){n===e.length?t.complete():(t.next(e[n++]),t.closed||this.schedule())})})}function kr(e,r){return new I(function(t){var n;return M(t,r,function(){n=e[Ae](),M(t,r,function(){var s,a,i;try{s=n.next(),a=s.value,i=s.done}catch(c){t.error(c);return}i?t.complete():t.next(a)},0,!0)}),function(){return y(n?.return)&&n.return()}})}function Te(e,r){if(!e)throw new Error("Iterable cannot be null");return new I(function(t){M(t,r,function(){var n=e[Symbol.asyncIterator]();M(t,r,function(){n.next().then(function(s){s.done?t.complete():t.next(s.value)})},0,!0)})})}function Or(e,r){return Te(ke(e),r)}function Jr(e,r){if(e!=null){if(we(e))return Mr(e,r);if(Ee(e))return Pr(e,r);if(Ie(e))return Ar(e,r);if(xe(e))return Te(e,r);if(Pe(e))return kr(e,r);if(Oe(e))return Or(e,r)}throw Me(e)}function _e(e,r){return r?Jr(e,r):ne(e)}function Cr(e){return e instanceof Date&&!isNaN(e)}function jr(e,r){return Y(function(t,n){var s=0;t.subscribe(H(n,function(a){n.next(e.call(r,a,s++))}))})}var Tr=Array.isArray;function _r(e,r){return Tr(r)?e.apply(void 0,j([],C(r))):e(r)}function $r(e){return jr(function(r){return _r(e,r)})}var Fr=Array.isArray,Gr=Object.getPrototypeOf,Rr=Object.prototype,Ur=Object.keys;function Lr(e){if(e.length===1){var r=e[0];if(Fr(r))return{args:r,keys:null};if(Nr(r)){var t=Ur(r);return{args:t.map(function(n){return r[n]}),keys:t}}}return{args:e,keys:null}}function Nr(e){return e&&typeof e=="object"&&Gr(e)===Rr}function Br(e,r){return e.reduce(function(t,n,s){return t[n]=r[s],t},{})}function Dr(){for(var e=[],r=0;r<arguments.length;r++)e[r]=arguments[r];var t=yr(e),n=hr(e),s=Lr(e),a=s.args,i=s.keys;if(a.length===0)return _e([],t);var c=new I(Vr(a,t,i?function(f){return Br(i,f)}:te));return n?c.pipe($r(n)):c}function Vr(e,r,t){return t===void 0&&(t=te),function(n){le(r,function(){for(var s=e.length,a=new Array(s),i=s,c=s,f=function(u){le(r,function(){var m=_e(e[u],r),v=!1;m.subscribe(H(n,function(d){a[u]=d,v||(v=!0,c--),c||n.next(t(a.slice()))},function(){--i||n.complete()}))},n)},o=0;o<s;o++)f(o)},n)}}function le(e,r,t){e?M(t,e,r):r()}function Yr(e,r,t){t===void 0&&(t=gr);var n=-1;return ve(r)?t=r:n=r,new I(function(s){var a=Cr(e)?+e-t.now():e;a<0&&(a=0);var i=0;return t.schedule(function(){s.closed||(s.next(i++),0<=n?this.schedule(void 0,n):s.complete())},a)})}function Hr(e,r){return r===void 0&&(r=be),Yr(e,e,r)}function qr(e,r){return r===void 0&&(r=!1),Y(function(t,n){var s=0;t.subscribe(H(n,function(a){var i=e(a,s++);(i||r)&&n.next(a),!i&&n.complete()}))})}const Xr=Ye(window.location,`${window.location.protocol}//${window.location.hostname}`),q=`${Xr}/graph/graph.html?dataset=Miserables`,$e=`${q}&play=0`,P=`${q}&play=0&splashAfter=false`;function zr(e){return l.createElement("iframe",{src:$e,...e})}const et={title:"Graphistry: Vanilla JS",component:zr,tags:["autodocs"]},x={style:{width:"100%",height:"100%",minHeight:"500px",border:"none"},allowFullScreen:!0},_={render:e=>l.createElement("iframe",{src:$e,...e})},$={render:e=>{const[r,t]=p.useState(null),[n,s]=p.useState(["loading..."]);return p.useEffect(()=>{if(!r)return;const a=E(r).subscribe(i=>s(c=>c.concat([`graphistryJS instantiated: ${Object.keys(i).join(", ")}`])),i=>s(c=>c.concat([`Error: ${i}`])),()=>s(i=>i.concat(["Completed"])));return()=>a.unsubscribe()},[r]),l.createElement("div",null,l.createElement("h3",null,"Instantiate GraphistryJS session for iframe"),l.createElement("ol",null,n.map((a,i)=>l.createElement("li",{key:i},a))),l.createElement("iframe",{...x,ref:t,src:`${q}&play=0&splashAfter=false`,...e}))}},fe=[{a:!0,b:!1},{a:!0,b:!0},{a:!1,b:!0},{a:!0,b:!0},{a:!0,b:!1},{a:!1,b:!1},{a:!0,b:!1},{a:!1,b:!1},{a:!0,b:!0}],z=(e,r)=>`${e?"A":".."} ${r?"B":".."}`,Kr=e=>{const r=p.useRef(null),[t,n]=p.useState(["loading..."]),s=o=>n(u=>u.concat([o])),[a,i]=p.useState(null),[c,f]=p.useState(null);return p.useEffect(()=>{r.current&&Dr([E(r.current),E(r.current)]).pipe(He(([o,u])=>o&&u),A(1e3),qe(([o,u])=>Hr(1500).pipe(Xe(m=>({idx:m,gA:o,gB:u})))),qr(({idx:o})=>o<fe.length),h(({idx:o})=>{o==0&&(s("Starting test"),console.log("APISUB","Starting test"))}),ze(({A:o,B:u},{gA:m,gB:v,idx:d})=>{const{a:b,b:g}=fe[d];return s(z(b,g)),console.log("APISUB",z(o,u)," -> ",z(b,g)),b&&!o&&(o=se(m).subscribe({next:S=>{f(S),console.log("APISUB","Subscription A got selection",S)},error:S=>console.error("APISUB","Subscription A got error",S),complete:()=>console.log("APISUB","Subscription A completed")})),!b&&o&&(o.unsubscribe(),o=null),g&&!u&&(u=se(v).subscribe({next:S=>{i(S),console.log("APISUB","Subscription B got selection",S)},error:S=>console.error("APISUB","Subscription B got error",S),complete:()=>console.log("APISUB","Subscription B completed")})),!g&&u&&(u.unsubscribe(),u=null),{A:o,B:u}},{A:null,B:null})).subscribe({error:o=>s(`Error: ${o}`),complete:()=>s("Completed")})},[r]),l.createElement("div",null,l.createElement("h3",null,"Test subscribe and unsubscribe to selections."),l.createElement("p",null,"Click or shift drag to make selextions in the viz."),l.createElement("ul",null,l.createElement("li",null,"A: ",JSON.stringify(a)),l.createElement("li",null,"B: ",JSON.stringify(c))),l.createElement("ol",null,t.map((o,u)=>l.createElement("li",{key:u},o))),l.createElement("iframe",{...x,ref:r,src:`${q}&play=0&splashAfter=false&session=cycle`,...e}))};console.log("Not exporting",Kr);const F={render:e=>{const[r,t]=p.useState(null),[n,s]=p.useState(["loading..."]);return p.useEffect(()=>{if(!r)return;const a=E(r).pipe(h(()=>s(i=>i.concat(["graphistryJS instantiated; changing settings"]))),w("background","#ff0000"),w("showToolbar",!1),h(()=>s(i=>i.concat(["Delaying 3s and changing settings again"]))),A(3e3),w("background","#00ff00"),w("showToolbar",!0),h(()=>s(i=>i.concat(["Delaying 3s and changing settings again"]))),A(3e3),w("background","#ff0000"),w("showToolbar",!1)).subscribe(i=>s(c=>c.concat([`pipeline event: ${Object.keys(i).join(", ")}`])),i=>s(c=>c.concat([`Error: ${i}`])),()=>s(i=>i.concat(["Completed"])));return()=>a.unsubscribe()},[r]),l.createElement("div",null,l.createElement("h3",null,"Set settings over time:"),l.createElement("ol",null,n.map((a,i)=>l.createElement("li",{key:i},a))),l.createElement("iframe",{...x,ref:t,src:P,...e}))}},G={render:e=>{const[r,t]=p.useState(null),[n,s]=p.useState(["loading..."]);return p.useEffect(()=>{if(!r)return;const a=(E(r).pipe(h(()=>s(i=>i.concat(["graphistryJS instantiated; pausing 3s..."]))),A(3e3),h(()=>s(i=>i.concat(["adding filters"]))),pe(e.filters||["point:community_infomap in (4, 5, 6)","point:degree > 1"]),de(e.exclusions||["edge:id = 1"]),Q("filters",!1)).subscribe(()=>null),()=>s(i=>i.concat(["Completed"])));return()=>a.unsubscribe?a.unsubscribe():null},[r]),l.createElement(l.Fragment,null,l.createElement("iframe",{...x,ref:t,src:P,...e}),l.createElement("pre",null,n.join(`
`)))}},R={render:e=>{const[r,t]=p.useState(null),[n,s]=p.useState(["loading..."]);return p.useEffect(()=>{if(!r)return;const a=(E(r).pipe(h(()=>s(i=>i.concat(["graphistryJS instantiated; pausing 3s..."]))),A(3e3),h(()=>s(i=>i.concat(["adding filters"]))),pe(e.filters||["point:community_infomap in (4, 5, 6)","point:degree > 1"]),de(e.exclusions||["edge:id = 1"]),Q("filters",!1),h(()=>s(i=>i.concat(["pausing before removing filters"]))),A(3e3),h(()=>s(i=>i.concat(["removing filters"]))),Ne(),Be()).subscribe(()=>null),()=>s(i=>i.concat(["Completed"])));return()=>a.unsubscribe?a.unsubscribe():null},[r]),l.createElement(l.Fragment,null,l.createElement("iframe",{...x,ref:t,src:P,...e}),l.createElement("pre",null,n.join(`
`)))}},U={render:e=>{const[r,t]=p.useState(null),[n,s]=p.useState(["loading..."]);return p.useEffect(()=>{if(!r)return;const a=(E(r).pipe(h(()=>s(i=>i.concat(["graphistryJS instantiated; pausing 3s..."]))),A(3e3),h(()=>s(i=>i.concat(["toggling panel filters"]))),Q("filters",!0)).subscribe(()=>null),()=>s(i=>i.concat(["Completed"])));return()=>a.unsubscribe?a.unsubscribe():null},[r]),l.createElement(l.Fragment,null,l.createElement("iframe",{...x,ref:t,src:P,...e}),l.createElement("pre",null,n.join(`
`)))}},L={render:e=>{const[r,t]=p.useState(null),[n,s]=p.useState(["loading..."]);return p.useEffect(()=>{if(!r)return;const a=(E(r).pipe(h(()=>s(i=>i.concat(["graphistryJS instantiated; pausing 3s..."]))),A(3e3),h(()=>s(i=>i.concat(["hiding chrome"]))),Ge(!1),Re(!1),Ue(!1),Le(!1)).subscribe(()=>null),()=>s(i=>i.concat(["Completed"])));return()=>a.unsubscribe?a.unsubscribe():null},[r]),l.createElement(l.Fragment,null,l.createElement("iframe",{...x,ref:t,src:P,...e}),l.createElement("pre",null,n.join(`
`)))}},N={render:e=>{const[r,t]=p.useState(null),[n,s]=p.useState(["loading..."]);return p.useEffect(()=>{if(!r)return;const a=(E(r).pipe(h(()=>s(i=>i.concat(["graphistryJS instantiated; pausing 3s..."]))),h(()=>s(i=>i.concat(["radial layout and axis"]))),w("lockedR",!0),w("background","#f0f0f0"),me([{r:40},{internal:!0,label:"my inner label",r:80},{r:120},{external:!0,label:"my outer label",r:160},{r:200},{r:220}])).subscribe(()=>null),()=>s(i=>i.concat(["Completed"])));return()=>a.unsubscribe?a.unsubscribe():null},[r]),l.createElement(l.Fragment,null,l.createElement("iframe",{...x,ref:t,src:P,...e}),l.createElement("pre",null,n.join(`
`)))}},B={render:e=>{const[r,t]=p.useState(null),[n,s]=p.useState(["loading..."]);return p.useEffect(()=>{if(!r)return;const a=(E(r).pipe(h(()=>s(i=>i.concat(["graphistryJS instantiated; pausing 3s..."]))),h(()=>s(i=>i.concat(["radial layout and axis"]))),w("lockedY",!0),w("background","#f0f0f0"),me([{label:"bottom category",bounds:{min:"bot min bound",max:"bot max bound"},y:0,width:100},{label:"mid category bottom",bounds:{min:"mid min",max:"mid max"},y:20,width:200},{label:"mid category top",y:40},{label:"top category",bounds:{min:"top min",max:"top max"},y:60,width:100}])).subscribe(()=>null),()=>s(i=>i.concat(["Completed"])));return()=>a.unsubscribe?a.unsubscribe():null},[r]),l.createElement(l.Fragment,null,l.createElement("iframe",{...x,ref:t,src:P,...e}),l.createElement("pre",null,n.join(`
`)))}},D={render:e=>{const[r,t]=p.useState(null),[n,s]=p.useState(["loading..."]),[a,i]=p.useState(null),[c,f]=p.useState(0),o=2e3;return p.useEffect(()=>{r&&E(r).pipe(h(u=>i(u))).subscribe(u=>s(m=>m.concat(["graphistryJS instantiated",String(u)])),u=>{console.error("Error:",u),s(m=>m.concat([`Error: ${u}`]))},()=>s(u=>u.concat(["Completed"])))},[r]),p.useEffect(()=>{if(!a||!c){console.debug("tick not ready",{g:a,tickCount:c});return}De(a).pipe(Ve(o)).subscribe(()=>s(u=>u.concat(["ticked"])),u=>s(m=>m.concat([`Error: ${u}`])),()=>s(u=>u.concat(["Completed"])))},[c]),l.createElement(l.Fragment,null,l.createElement("button",{onClick:()=>{f(c+1)}},"Run ",o/1e3,"s of ticks"),l.createElement("iframe",{...x,ref:t,src:P,...e}),l.createElement("pre",null,n.join(`
`)))}};_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  render: args => <iframe src={lesMisConfigured} {...args} />
}`,..._.parameters?.docs?.source}}};$.parameters={...$.parameters,docs:{...$.parameters?.docs,source:{originalSource:`{
  render: args => {
    const [iframe, setIframe] = useState(null);
    const [messages, setMessages] = useState(['loading...']);
    useEffect(() => {
      if (!iframe) return;
      //////// Instantiate GraphistryJS for an iframe
      const sub = graphistryJS(iframe).subscribe(g => setMessages(arr => arr.concat([\`graphistryJS instantiated: \${Object.keys(g).join(', ')}\`])), err => setMessages(arr => arr.concat([\`Error: \${err}\`])), () => setMessages(arr => arr.concat(['Completed'])));
      ////////
      return () => sub.unsubscribe();
    }, [iframe]);
    return <div>
        <h3>Instantiate GraphistryJS session for iframe</h3>
        <ol>
          {messages.map((m, i) => <li key={i}>{m}</li>)}
        </ol>
        <iframe {...defaultIframeProps} ref={setIframe} src={\`\${lesMisPath}&play=0&splashAfter=false\`} {...args} />
      </div>;
  }
}`,...$.parameters?.docs?.source}}};F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  render: args => {
    const [iframe, setIframe] = useState(null);
    const [messages, setMessages] = useState(['loading...']);
    useEffect(() => {
      if (!iframe) return;
      //////// Instantiate GraphistryJS for an iframe
      const sub = graphistryJS(iframe).pipe(tap(() => setMessages(arr => arr.concat([\`graphistryJS instantiated; changing settings\`]))), updateSetting('background', '#ff0000'), updateSetting('showToolbar', false), tap(() => setMessages(arr => arr.concat([\`Delaying 3s and changing settings again\`]))), delay(3000), updateSetting('background', '#00ff00'), updateSetting('showToolbar', true), tap(() => setMessages(arr => arr.concat([\`Delaying 3s and changing settings again\`]))), delay(3000), updateSetting('background', '#ff0000'), updateSetting('showToolbar', false)).subscribe(v => setMessages(arr => arr.concat([\`pipeline event: \${Object.keys(v).join(', ')}\`])), err => setMessages(arr => arr.concat([\`Error: \${err}\`])), () => setMessages(arr => arr.concat(['Completed'])));
      ////////
      return () => sub.unsubscribe();
    }, [iframe]);
    return <div>
        <h3>Set settings over time:</h3>
        <ol>
          {messages.map((m, i) => <li key={i}>{m}</li>)}
        </ol>
        <iframe {...defaultIframeProps} ref={setIframe} src={lesMisNoPlayNoSplash} {...args} />
      </div>;
  }
}`,...F.parameters?.docs?.source}}};G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  render: args => {
    const [iframe, setIframe] = useState(null);
    const [messages, setMessages] = useState(['loading...']);
    useEffect(() => {
      if (!iframe) return;
      //////// Instantiate GraphistryJS for an iframe
      const sub = (graphistryJS(iframe).pipe(tap(() => setMessages(arr => arr.concat([\`graphistryJS instantiated; pausing 3s...\`]))), delay(3000), tap(() => setMessages(arr => arr.concat([\`adding filters\`]))), addFilters(args.filters || ['point:community_infomap in (4, 5, 6)', 'point:degree > 1']), addExclusions(args.exclusions || ['edge:id = 1']), togglePanel('filters', false)).subscribe(() => null), err => setMessages(arr => arr.concat([\`Error: \${err}\`])), () => setMessages(arr => arr.concat(['Completed'])));
      ////////
      return () => sub.unsubscribe ? sub.unsubscribe() : null;
    }, [iframe]);
    return <>
      <iframe {...defaultIframeProps} ref={setIframe} src={lesMisNoPlayNoSplash} {...args} />
      <pre>{messages.join('\\n')}</pre>
      </>;
  }
}`,...G.parameters?.docs?.source}}};R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  render: args => {
    const [iframe, setIframe] = useState(null);
    const [messages, setMessages] = useState(['loading...']);
    useEffect(() => {
      if (!iframe) return;
      //////// Instantiate GraphistryJS for an iframe
      const sub = (graphistryJS(iframe).pipe(tap(() => setMessages(arr => arr.concat([\`graphistryJS instantiated; pausing 3s...\`]))), delay(3000), tap(() => setMessages(arr => arr.concat([\`adding filters\`]))), addFilters(args.filters || ['point:community_infomap in (4, 5, 6)', 'point:degree > 1']), addExclusions(args.exclusions || ['edge:id = 1']), togglePanel('filters', false), tap(() => setMessages(arr => arr.concat([\`pausing before removing filters\`]))), delay(3000), tap(() => setMessages(arr => arr.concat([\`removing filters\`]))), resetFilters(), resetExclusions()).subscribe(() => null), err => setMessages(arr => arr.concat([\`Error: \${err}\`])), () => setMessages(arr => arr.concat(['Completed'])));
      ////////
      return () => sub.unsubscribe ? sub.unsubscribe() : null;
    }, [iframe]);
    return <>
      <iframe {...defaultIframeProps} ref={setIframe} src={lesMisNoPlayNoSplash} {...args} />
      <pre>{messages.join('\\n')}</pre>
      </>;
  }
}`,...R.parameters?.docs?.source}}};U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
  render: args => {
    const [iframe, setIframe] = useState(null);
    const [messages, setMessages] = useState(['loading...']);
    useEffect(() => {
      if (!iframe) return;
      //////// Instantiate GraphistryJS for an iframe
      const sub = (graphistryJS(iframe).pipe(tap(() => setMessages(arr => arr.concat([\`graphistryJS instantiated; pausing 3s...\`]))), delay(3000), tap(() => setMessages(arr => arr.concat([\`toggling panel filters\`]))), togglePanel('filters', true)).subscribe(() => null), err => setMessages(arr => arr.concat([\`Error: \${err}\`])), () => setMessages(arr => arr.concat(['Completed'])));
      ////////
      return () => sub.unsubscribe ? sub.unsubscribe() : null;
    }, [iframe]);
    return <>
      <iframe {...defaultIframeProps} ref={setIframe} src={lesMisNoPlayNoSplash} {...args} />
      <pre>{messages.join('\\n')}</pre>
      </>;
  }
}`,...U.parameters?.docs?.source}}};L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  render: args => {
    const [iframe, setIframe] = useState(null);
    const [messages, setMessages] = useState(['loading...']);
    useEffect(() => {
      if (!iframe) return;
      //////// Instantiate GraphistryJS for an iframe
      const sub = (graphistryJS(iframe).pipe(tap(() => setMessages(arr => arr.concat([\`graphistryJS instantiated; pausing 3s...\`]))), delay(3000), tap(() => setMessages(arr => arr.concat([\`hiding chrome\`]))), toggleToolbar(false), toggleHistograms(false), toggleTimebars(false), toggleInspector(false)).subscribe(() => null), err => setMessages(arr => arr.concat([\`Error: \${err}\`])), () => setMessages(arr => arr.concat(['Completed'])));
      ////////
      return () => sub.unsubscribe ? sub.unsubscribe() : null;
    }, [iframe]);
    return <>
      <iframe {...defaultIframeProps} ref={setIframe} src={lesMisNoPlayNoSplash} {...args} />
      <pre>{messages.join('\\n')}</pre>
      </>;
  }
}`,...L.parameters?.docs?.source}}};N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  render: args => {
    const [iframe, setIframe] = useState(null);
    const [messages, setMessages] = useState(['loading...']);
    useEffect(() => {
      if (!iframe) return;
      //////// Instantiate GraphistryJS for an iframe
      const sub = (graphistryJS(iframe).pipe(tap(() => setMessages(arr => arr.concat([\`graphistryJS instantiated; pausing 3s...\`]))), tap(() => setMessages(arr => arr.concat([\`radial layout and axis\`]))), updateSetting('lockedR', true),
      // any position clustering preserves radius from the center
      updateSetting('background', '#f0f0f0'), encodeAxis([{
        r: 40
      }, {
        internal: true,
        label: 'my inner label',
        r: 80
      }, {
        r: 120
      }, {
        external: true,
        label: 'my outer label',
        r: 160
      }, {
        r: 200
      }, {
        r: 220
      }])).subscribe(() => null), err => setMessages(arr => arr.concat([\`Error: \${err}\`])), () => setMessages(arr => arr.concat(['Completed'])));
      ////////
      return () => sub.unsubscribe ? sub.unsubscribe() : null;
    }, [iframe]);
    return <>
      <iframe {...defaultIframeProps} ref={setIframe} src={lesMisNoPlayNoSplash} {...args} />
      <pre>{messages.join('\\n')}</pre>
      </>;
  }
}`,...N.parameters?.docs?.source}}};B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  render: args => {
    const [iframe, setIframe] = useState(null);
    const [messages, setMessages] = useState(['loading...']);
    useEffect(() => {
      if (!iframe) return;
      //////// Instantiate GraphistryJS for an iframe
      const sub = (graphistryJS(iframe).pipe(tap(() => setMessages(arr => arr.concat([\`graphistryJS instantiated; pausing 3s...\`]))),
      //delay(1000),
      tap(() => setMessages(arr => arr.concat([\`radial layout and axis\`]))), updateSetting('lockedY', true),
      // any position clustering preserves radius from the center
      updateSetting('background', '#f0f0f0'), encodeAxis([{
        label: 'bottom category',
        bounds: {
          min: 'bot min bound',
          max: 'bot max bound'
        },
        y: 0,
        width: 100
      }, {
        label: 'mid category bottom',
        bounds: {
          min: 'mid min',
          max: 'mid max'
        },
        y: 20,
        width: 200
      }, {
        label: 'mid category top',
        //bounds: {min: 'mid top min', max: 'mid top max'},
        y: 40
        //width: 20
      }, {
        label: 'top category',
        bounds: {
          min: 'top min',
          max: 'top max'
        },
        y: 60,
        width: 100
      }])).subscribe(() => null), err => setMessages(arr => arr.concat([\`Error: \${err}\`])), () => setMessages(arr => arr.concat(['Completed'])));
      ////////
      return () => sub.unsubscribe ? sub.unsubscribe() : null;
    }, [iframe]);
    return <>
      <iframe {...defaultIframeProps} ref={setIframe} src={lesMisNoPlayNoSplash} {...args} />
      <pre>{messages.join('\\n')}</pre>
      </>;
  }
}`,...B.parameters?.docs?.source}}};D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  render: args => {
    const [iframe, setIframe] = useState(null);
    const [messages, setMessages] = useState(['loading...']);
    const [g, setG] = useState(null);
    const [tickCount, setTickCount] = useState(0);
    const milliseconds = 2000;
    useEffect(() => {
      if (!iframe) return;
      //////// Instantiate GraphistryJS for an iframe
      graphistryJS(iframe).pipe(tap(g => setG(g))).subscribe(g => setMessages(arr => arr.concat([\`graphistryJS instantiated\`, String(g)])), err => {
        console.error('Error:', err);
        setMessages(arr => arr.concat([\`Error: \${err}\`]));
      }, () => setMessages(arr => arr.concat(['Completed'])));
    }, [iframe]);
    useEffect(() => {
      if (!g || !tickCount) {
        console.debug('tick not ready', {
          g,
          tickCount
        });
        return;
      }
      of(g).pipe(tickClustering(milliseconds)
      //toggleClustering(tickCount % 2 == 1), //or as a toggle
      ).subscribe(() => setMessages(arr => arr.concat([\`ticked\`])), err => setMessages(arr => arr.concat([\`Error: \${err}\`])), () => setMessages(arr => arr.concat(['Completed'])));
    }, [tickCount]);
    return <>
      <button onClick={() => {
        setTickCount(tickCount + 1);
      }}>Run {milliseconds / 1000}s of ticks</button>    
      <iframe {...defaultIframeProps} ref={setIframe} src={lesMisNoPlayNoSplash} {...args} />
      <pre>{messages.join('\\n')}</pre>
    </>;
  }
}`,...D.parameters?.docs?.source}}};const rt=["PredefinedDataset","InstantiateGraphistryJS","SetSettings","setFilters","ResetFilters","togglePanelFilters","HideChrome","radialLayoutAndAxis","verticalLayoutAndAxis","tick"];export{L as HideChrome,$ as InstantiateGraphistryJS,_ as PredefinedDataset,R as ResetFilters,F as SetSettings,rt as __namedExportsOrder,et as default,N as radialLayoutAndAxis,G as setFilters,D as tick,U as togglePanelFilters,B as verticalLayoutAndAxis};
