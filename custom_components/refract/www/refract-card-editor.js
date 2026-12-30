var De=Object.defineProperty;var je=Object.getOwnPropertyDescriptor;var R=(a,e,t,o)=>{for(var r=o>1?void 0:o?je(e,t):e,i=a.length-1,s;i>=0;i--)(s=a[i])&&(r=(o?s(e,t,r):s(r))||r);return o&&r&&De(e,t,r),r};var H=globalThis,q=H.ShadowRoot&&(H.ShadyCSS===void 0||H.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,J=Symbol(),ge=new WeakMap,P=class{constructor(e,t,o){if(this._$cssResult$=!0,o!==J)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(q&&e===void 0){let o=t!==void 0&&t.length===1;o&&(e=ge.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),o&&ge.set(t,e))}return e}toString(){return this.cssText}},ue=a=>new P(typeof a=="string"?a:a+"",void 0,J),F=(a,...e)=>{let t=a.length===1?a[0]:e.reduce((o,r,i)=>o+(s=>{if(s._$cssResult$===!0)return s.cssText;if(typeof s=="number")return s;throw Error("Value passed to 'css' function must be a 'css' function result: "+s+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(r)+a[i+1],a[0]);return new P(t,a,J)},me=(a,e)=>{if(q)a.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let o=document.createElement("style"),r=H.litNonce;r!==void 0&&o.setAttribute("nonce",r),o.textContent=t.cssText,a.appendChild(o)}},Z=q?a=>a:a=>a instanceof CSSStyleSheet?(e=>{let t="";for(let o of e.cssRules)t+=o.cssText;return ue(t)})(a):a;var{is:Le,defineProperty:He,getOwnPropertyDescriptor:qe,getOwnPropertyNames:Fe,getOwnPropertySymbols:Be,getPrototypeOf:Ve}=Object,B=globalThis,fe=B.trustedTypes,Ke=fe?fe.emptyScript:"",We=B.reactiveElementPolyfillSupport,T=(a,e)=>a,O={toAttribute(a,e){switch(e){case Boolean:a=a?Ke:null;break;case Object:case Array:a=a==null?a:JSON.stringify(a)}return a},fromAttribute(a,e){let t=a;switch(e){case Boolean:t=a!==null;break;case Number:t=a===null?null:Number(a);break;case Object:case Array:try{t=JSON.parse(a)}catch{t=null}}return t}},V=(a,e)=>!Le(a,e),xe={attribute:!0,type:String,converter:O,reflect:!1,useDefault:!1,hasChanged:V};Symbol.metadata??=Symbol("metadata"),B.litPropertyMetadata??=new WeakMap;var f=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=xe){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let o=Symbol(),r=this.getPropertyDescriptor(e,o,t);r!==void 0&&He(this.prototype,e,r)}}static getPropertyDescriptor(e,t,o){let{get:r,set:i}=qe(this.prototype,e)??{get(){return this[t]},set(s){this[t]=s}};return{get:r,set(s){let n=r?.call(this);i?.call(this,s),this.requestUpdate(e,n,o)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??xe}static _$Ei(){if(this.hasOwnProperty(T("elementProperties")))return;let e=Ve(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(T("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(T("properties"))){let t=this.properties,o=[...Fe(t),...Be(t)];for(let r of o)this.createProperty(r,t[r])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[o,r]of t)this.elementProperties.set(o,r)}this._$Eh=new Map;for(let[t,o]of this.elementProperties){let r=this._$Eu(t,o);r!==void 0&&this._$Eh.set(r,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let o=new Set(e.flat(1/0).reverse());for(let r of o)t.unshift(Z(r))}else e!==void 0&&t.push(Z(e));return t}static _$Eu(e,t){let o=t.attribute;return o===!1?void 0:typeof o=="string"?o:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let o of t.keys())this.hasOwnProperty(o)&&(e.set(o,this[o]),delete this[o]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return me(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,o){this._$AK(e,o)}_$ET(e,t){let o=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,o);if(r!==void 0&&o.reflect===!0){let i=(o.converter?.toAttribute!==void 0?o.converter:O).toAttribute(t,o.type);this._$Em=e,i==null?this.removeAttribute(r):this.setAttribute(r,i),this._$Em=null}}_$AK(e,t){let o=this.constructor,r=o._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let i=o.getPropertyOptions(r),s=typeof i.converter=="function"?{fromAttribute:i.converter}:i.converter?.fromAttribute!==void 0?i.converter:O;this._$Em=r;let n=s.fromAttribute(t,i.type);this[r]=n??this._$Ej?.get(r)??n,this._$Em=null}}requestUpdate(e,t,o,r=!1,i){if(e!==void 0){let s=this.constructor;if(r===!1&&(i=this[e]),o??=s.getPropertyOptions(e),!((o.hasChanged??V)(i,t)||o.useDefault&&o.reflect&&i===this._$Ej?.get(e)&&!this.hasAttribute(s._$Eu(e,o))))return;this.C(e,t,o)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:o,reflect:r,wrapped:i},s){o&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,s??t??this[e]),i!==!0||s!==void 0)||(this._$AL.has(e)||(this.hasUpdated||o||(t=void 0),this._$AL.set(e,t)),r===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[r,i]of this._$Ep)this[r]=i;this._$Ep=void 0}let o=this.constructor.elementProperties;if(o.size>0)for(let[r,i]of o){let{wrapped:s}=i,n=this[r];s!==!0||this._$AL.has(r)||n===void 0||this.C(r,void 0,i,n)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(o=>o.hostUpdate?.()),this.update(t)):this._$EM()}catch(o){throw e=!1,this._$EM(),o}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};f.elementStyles=[],f.shadowRootOptions={mode:"open"},f[T("elementProperties")]=new Map,f[T("finalized")]=new Map,We?.({ReactiveElement:f}),(B.reactiveElementVersions??=[]).push("2.1.2");var ae=globalThis,we=a=>a,K=ae.trustedTypes,_e=K?K.createPolicy("lit-html",{createHTML:a=>a}):void 0,Ae="$lit$",b=`lit$${Math.random().toFixed(9).slice(2)}$`,Se="?"+b,Ye=`<${Se}>`,$=document,I=()=>$.createComment(""),M=a=>a===null||typeof a!="object"&&typeof a!="function",ie=Array.isArray,Ge=a=>ie(a)||typeof a?.[Symbol.iterator]=="function",Q=`[ 	
\f\r]`,N=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,be=/-->/g,ye=/>/g,v=RegExp(`>|${Q}(?:([^\\s"'>=/]+)(${Q}*=${Q}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),ve=/'/g,ke=/"/g,Ee=/^(?:script|style|textarea|title)$/i,se=a=>(e,...t)=>({_$litType$:a,strings:e,values:t}),x=se(1),ct=se(2),pt=se(3),A=Symbol.for("lit-noChange"),l=Symbol.for("lit-nothing"),$e=new WeakMap,k=$.createTreeWalker($,129);function ze(a,e){if(!ie(a)||!a.hasOwnProperty("raw"))throw Error("invalid template strings array");return _e!==void 0?_e.createHTML(e):e}var Je=(a,e)=>{let t=a.length-1,o=[],r,i=e===2?"<svg>":e===3?"<math>":"",s=N;for(let n=0;n<t;n++){let c=a[n],h,u,d=-1,m=0;for(;m<c.length&&(s.lastIndex=m,u=s.exec(c),u!==null);)m=s.lastIndex,s===N?u[1]==="!--"?s=be:u[1]!==void 0?s=ye:u[2]!==void 0?(Ee.test(u[2])&&(r=RegExp("</"+u[2],"g")),s=v):u[3]!==void 0&&(s=v):s===v?u[0]===">"?(s=r??N,d=-1):u[1]===void 0?d=-2:(d=s.lastIndex-u[2].length,h=u[1],s=u[3]===void 0?v:u[3]==='"'?ke:ve):s===ke||s===ve?s=v:s===be||s===ye?s=N:(s=v,r=void 0);let _=s===v&&a[n+1].startsWith("/>")?" ":"";i+=s===N?c+Ye:d>=0?(o.push(h),c.slice(0,d)+Ae+c.slice(d)+b+_):c+b+(d===-2?n:_)}return[ze(a,i+(a[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),o]},U=class a{constructor({strings:e,_$litType$:t},o){let r;this.parts=[];let i=0,s=0,n=e.length-1,c=this.parts,[h,u]=Je(e,t);if(this.el=a.createElement(h,o),k.currentNode=this.el.content,t===2||t===3){let d=this.el.content.firstChild;d.replaceWith(...d.childNodes)}for(;(r=k.nextNode())!==null&&c.length<n;){if(r.nodeType===1){if(r.hasAttributes())for(let d of r.getAttributeNames())if(d.endsWith(Ae)){let m=u[s++],_=r.getAttribute(d).split(b),L=/([.?@])?(.*)/.exec(m);c.push({type:1,index:i,name:L[2],strings:_,ctor:L[1]==="."?ee:L[1]==="?"?te:L[1]==="@"?oe:C}),r.removeAttribute(d)}else d.startsWith(b)&&(c.push({type:6,index:i}),r.removeAttribute(d));if(Ee.test(r.tagName)){let d=r.textContent.split(b),m=d.length-1;if(m>0){r.textContent=K?K.emptyScript:"";for(let _=0;_<m;_++)r.append(d[_],I()),k.nextNode(),c.push({type:2,index:++i});r.append(d[m],I())}}}else if(r.nodeType===8)if(r.data===Se)c.push({type:2,index:i});else{let d=-1;for(;(d=r.data.indexOf(b,d+1))!==-1;)c.push({type:7,index:i}),d+=b.length-1}i++}}static createElement(e,t){let o=$.createElement("template");return o.innerHTML=e,o}};function z(a,e,t=a,o){if(e===A)return e;let r=o!==void 0?t._$Co?.[o]:t._$Cl,i=M(e)?void 0:e._$litDirective$;return r?.constructor!==i&&(r?._$AO?.(!1),i===void 0?r=void 0:(r=new i(a),r._$AT(a,t,o)),o!==void 0?(t._$Co??=[])[o]=r:t._$Cl=r),r!==void 0&&(e=z(a,r._$AS(a,e.values),r,o)),e}var X=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:o}=this._$AD,r=(e?.creationScope??$).importNode(t,!0);k.currentNode=r;let i=k.nextNode(),s=0,n=0,c=o[0];for(;c!==void 0;){if(s===c.index){let h;c.type===2?h=new D(i,i.nextSibling,this,e):c.type===1?h=new c.ctor(i,c.name,c.strings,this,e):c.type===6&&(h=new re(i,this,e)),this._$AV.push(h),c=o[++n]}s!==c?.index&&(i=k.nextNode(),s++)}return k.currentNode=$,r}p(e){let t=0;for(let o of this._$AV)o!==void 0&&(o.strings!==void 0?(o._$AI(e,o,t),t+=o.strings.length-2):o._$AI(e[t])),t++}},D=class a{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,o,r){this.type=2,this._$AH=l,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=o,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=z(this,e,t),M(e)?e===l||e==null||e===""?(this._$AH!==l&&this._$AR(),this._$AH=l):e!==this._$AH&&e!==A&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):Ge(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==l&&M(this._$AH)?this._$AA.nextSibling.data=e:this.T($.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:o}=e,r=typeof o=="number"?this._$AC(e):(o.el===void 0&&(o.el=U.createElement(ze(o.h,o.h[0]),this.options)),o);if(this._$AH?._$AD===r)this._$AH.p(t);else{let i=new X(r,this),s=i.u(this.options);i.p(t),this.T(s),this._$AH=i}}_$AC(e){let t=$e.get(e.strings);return t===void 0&&$e.set(e.strings,t=new U(e)),t}k(e){ie(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,o,r=0;for(let i of e)r===t.length?t.push(o=new a(this.O(I()),this.O(I()),this,this.options)):o=t[r],o._$AI(i),r++;r<t.length&&(this._$AR(o&&o._$AB.nextSibling,r),t.length=r)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let o=we(e).nextSibling;we(e).remove(),e=o}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},C=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,o,r,i){this.type=1,this._$AH=l,this._$AN=void 0,this.element=e,this.name=t,this._$AM=r,this.options=i,o.length>2||o[0]!==""||o[1]!==""?(this._$AH=Array(o.length-1).fill(new String),this.strings=o):this._$AH=l}_$AI(e,t=this,o,r){let i=this.strings,s=!1;if(i===void 0)e=z(this,e,t,0),s=!M(e)||e!==this._$AH&&e!==A,s&&(this._$AH=e);else{let n=e,c,h;for(e=i[0],c=0;c<i.length-1;c++)h=z(this,n[o+c],t,c),h===A&&(h=this._$AH[c]),s||=!M(h)||h!==this._$AH[c],h===l?e=l:e!==l&&(e+=(h??"")+i[c+1]),this._$AH[c]=h}s&&!r&&this.j(e)}j(e){e===l?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},ee=class extends C{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===l?void 0:e}},te=class extends C{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==l)}},oe=class extends C{constructor(e,t,o,r,i){super(e,t,o,r,i),this.type=5}_$AI(e,t=this){if((e=z(this,e,t,0)??l)===A)return;let o=this._$AH,r=e===l&&o!==l||e.capture!==o.capture||e.once!==o.once||e.passive!==o.passive,i=e!==l&&(o===l||r);r&&this.element.removeEventListener(this.name,this,o),i&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},re=class{constructor(e,t,o){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=o}get _$AU(){return this._$AM._$AU}_$AI(e){z(this,e)}};var Ze=ae.litHtmlPolyfillSupport;Ze?.(U,D),(ae.litHtmlVersions??=[]).push("3.3.3");var Ce=(a,e,t)=>{let o=t?.renderBefore??e,r=o._$litPart$;if(r===void 0){let i=t?.renderBefore??null;o._$litPart$=r=new D(e.insertBefore(I(),i),i,void 0,t??{})}return r._$AI(a),r};var ne=globalThis,y=class extends f{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Ce(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return A}};y._$litElement$=!0,y.finalized=!0,ne.litElementHydrateSupport?.({LitElement:y});var Qe=ne.litElementPolyfillSupport;Qe?.({LitElement:y});(ne.litElementVersions??=[]).push("4.2.2");var Xe={attribute:!0,type:String,converter:O,reflect:!1,hasChanged:V},et=(a=Xe,e,t)=>{let{kind:o,metadata:r}=t,i=globalThis.litPropertyMetadata.get(r);if(i===void 0&&globalThis.litPropertyMetadata.set(r,i=new Map),o==="setter"&&((a=Object.create(a)).wrapped=!0),i.set(t.name,a),o==="accessor"){let{name:s}=t;return{set(n){let c=e.get.call(this);e.set.call(this,n),this.requestUpdate(s,c,a,!0,n)},init(n){return n!==void 0&&this.C(s,void 0,a,n),n}}}if(o==="setter"){let{name:s}=t;return function(n){let c=this[s];e.call(this,n),this.requestUpdate(s,c,a,!0,n)}}throw Error("Unsupported decorator location: "+o)};function j(a){return(e,t)=>typeof t=="object"?et(a,e,t):((o,r,i)=>{let s=r.hasOwnProperty(i);return r.constructor.createProperty(i,o),s?Object.getOwnPropertyDescriptor(r,i):void 0})(a,e,t)}function Re(a){return j({...a,state:!0,attribute:!1})}var ce=a=>e=>{if(customElements.get(a)){console.warn(`[refract-stats-card] <${a}> is already registered, probably by the standalone HACS card. Remove that copy to use the card that ships with the Refract integration.`);return}try{customElements.define(a,e)}catch(t){let o=t;console.warn(`[refract-stats-card] <${a}> could not be registered (${o?.name??"error"}: ${o?.message??t}); another copy of the card is probably loaded.`)}};var Pe="refract-section-card-editor",Te="refract-stats-card-editor",Y="refract";var Qt=F`
  :host {
    display: block;
  }
  ha-card {
    --c-movies: var(--refract-color-movies, #2a78d6);
    --c-shows: var(--refract-color-shows, #eb6834);
    --c-anime: var(--refract-color-anime, #1baf7a);
    --c-games: var(--refract-color-games, #d6409f);
    --c-accent: var(--refract-color-accent, #6250d6);
    --c-completed: var(--refract-color-completed, #6c5ce7);
    --c-up-to-date: var(--refract-color-up-to-date, #1dbf73);
    --c-watchlist: var(--refract-color-watchlist, #3b9ae1);
    --c-in-progress: var(--refract-color-in-progress, #f6c453);
    --c-on-hold: var(--refract-color-on-hold, #e57256);
    --c-dropped: var(--refract-color-dropped, #d9393a);
    --track: var(--divider-color, rgba(127, 127, 127, 0.3));
    --tile-bg: var(--refract-tile-background, var(--secondary-background-color, rgba(127, 127, 127, 0.12)));
    --hero-font: var(--refract-hero-font, "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif);
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    container-type: inline-size;
    overflow: hidden;
    color: var(--primary-text-color);
  }
  .muted {
    color: var(--secondary-text-color);
  }
  .label {
    font-size: 12px;
    color: var(--secondary-text-color);
  }
  button {
    font: inherit;
    color: inherit;
  }

  /* header */
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .brand ha-icon {
    --mdc-icon-size: 20px;
    color: var(--c-accent);
    flex: none;
  }
  .brand .name {
    font-size: 16px;
    font-weight: 500;
  }
  .brand .sub {
    font-size: 12px;
    color: var(--secondary-text-color);
  }
  .last {
    font-size: 12px;
    color: var(--secondary-text-color);
    text-align: right;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }

  /* hero */
  .hero {
    display: flex;
    flex-wrap: wrap;
    gap: 14px 20px;
    align-items: flex-end;
  }
  .hero-main {
    flex: 1 1 200px;
  }
  .big {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 0 12px;
  }
  .big.short {
    gap: 0 14px;
  }
  .big.short .part {
    gap: 2px;
  }
  .big.short .unit {
    font-size: 18px;
  }
  .big .part {
    display: flex;
    align-items: baseline;
    gap: 6px;
  }
  .big .num {
    font-family: var(--hero-font);
    font-size: 52px;
    line-height: 1.1;
    font-variant-numeric: tabular-nums lining-nums;
  }
  .big .num.second {
    font-size: 30px;
  }
  .big .unit {
    font-size: 14px;
    color: var(--secondary-text-color);
  }
  .tiles {
    display: grid;
    grid-template-columns: repeat(var(--cols, 3), minmax(0, 1fr));
    gap: 8px;
    flex: 1 1 240px;
  }
  .tile {
    flex: 1;
    min-width: 0;
    background: var(--tile-bg);
    border-radius: 8px;
    padding: 10px;
  }
  .tile .value {
    font-size: 20px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
  /* most watched */
  .panel.picks {
    container-type: inline-size;
    container-name: picks;
  }
  .picks-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px 14px;
    align-items: start;
  }
  /* narrow cards (phones): the same two columns, with smaller tiles */
  @container picks (max-width: 400px) {
    .panel.picks .picks-grid {
      gap: 10px 10px;
    }
    .panel.picks .pick {
      gap: 7px;
    }
    .panel.picks .pick-avatar {
      width: 36px;
      height: 36px;
      --mdc-icon-size: 18px;
    }
    .panel.picks .pick-avatar .flag {
      font-size: 20px;
    }
    .panel.picks .pick-avatar .initials {
      font-size: 12px;
    }
    .panel.picks .pick-label,
    .panel.picks .pick-sub {
      font-size: 10.5px;
    }
    .panel.picks .pick-name {
      font-size: 13px;
    }
    .panel.picks .pick-chevron {
      --mdc-icon-size: 16px;
    }
    .panel.picks .pick-avatar.small {
      width: 28px;
      height: 28px;
    }
  }
  .pick-cell {
    min-width: 0;
  }
  .pick {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    width: 100%;
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
  }
  button.pick {
    cursor: pointer;
    border-radius: 12px;
  }
  button.pick:focus-visible {
    outline: 2px solid var(--c-accent);
    outline-offset: 2px;
  }
  .pick-chevron {
    flex: none;
    margin: -3px 0;
    color: var(--secondary-text-color);
    --mdc-icon-size: 18px;
  }
  .pick-runners {
    list-style: none;
    margin: 8px 0 0;
    padding: 0 0 0 4px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .pick-runners li {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .pick-runners .pick-name {
    font-size: 13px;
  }
  .pick-rank {
    flex: none;
    width: 14px;
    text-align: center;
    font-size: 12px;
    color: var(--secondary-text-color);
  }
  .pick-avatar.small {
    width: 32px;
    height: 32px;
    --mdc-icon-size: 18px;
  }
  .pick-avatar.small .flag {
    font-size: 18px;
  }
  .pick-avatar.small .initials {
    font-size: 11px;
  }
  .picks-progress {
    margin-top: 12px;
    height: 6px;
    border-radius: 3px;
    background: color-mix(in srgb, var(--c-accent) 18%, transparent);
    overflow: hidden;
  }
  .picks-progress > span {
    display: block;
    height: 100%;
    border-radius: 3px;
    background: var(--c-accent);
    transition: width 0.4s ease;
  }
  .pick-avatar {
    flex: none;
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    overflow: hidden;
    background: color-mix(in srgb, var(--c-accent) 16%, transparent);
    color: var(--c-accent);
    --mdc-icon-size: 24px;
  }
  .pick-avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .pick-avatar .flag {
    font-family: "Twemoji Country Flags", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif;
    font-size: 26px;
    line-height: 1;
  }
  .pick-avatar .initials {
    font-size: 15px;
    font-weight: 600;
  }
  .pick-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
    line-height: 1.3;
  }
  .pick-label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    font-size: 12px;
    color: var(--secondary-text-color);
  }
  .pick-name {
    font-size: 15px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pick-sub {
    font-size: 12px;
    color: var(--secondary-text-color);
    font-variant-numeric: tabular-nums;
  }
  /* monthly wrap */
  .wrap-nav {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .wrap-view {
    height: 32px;
    padding: 0 12px;
    margin-right: 2px;
    border: 0;
    border-radius: 16px;
    background: var(--tile-bg);
    color: var(--primary-text-color);
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }
  .wrap-view:focus-visible {
    outline: 2px solid var(--c-accent);
    outline-offset: 2px;
  }
  .wrap-months {
    gap: 4px;
  }
  .wrap-months .wrap-day {
    border-radius: 4px;
  }
  .wrap-arrow {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--tile-bg);
    color: var(--primary-text-color);
    cursor: pointer;
    --mdc-icon-size: 20px;
  }
  .wrap-arrow:disabled {
    opacity: 0.35;
    cursor: default;
  }
  .wrap-arrow:focus-visible,
  .wrap-tab:focus-visible {
    outline: 2px solid var(--c-accent);
    outline-offset: 2px;
  }
  .wrap-month {
    font-size: 22px;
    font-weight: 600;
    line-height: 1.2;
  }
  .wrap-tabs {
    display: flex;
    gap: 6px;
    margin: 12px 0;
    overflow-x: auto;
  }
  .wrap-tab {
    flex: none;
    padding: 5px 12px;
    border: 0;
    border-radius: 14px;
    background: var(--tile-bg);
    color: var(--secondary-text-color);
    font: inherit;
    font-size: 13px;
    cursor: pointer;
  }
  .wrap-tab.active {
    background: color-mix(in srgb, var(--c-accent) 18%, transparent);
    color: var(--c-accent);
    font-weight: 600;
  }
  .wrap-hero {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px 10px;
    margin-bottom: 10px;
  }
  .wrap-hours {
    font-size: 40px;
    font-weight: 500;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .wrap-unit {
    color: var(--secondary-text-color);
  }
  .wrap-tiles {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(72px, 1fr));
    gap: 8px;
    margin-top: 8px;
  }
  .wrap-tiles.two {
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  }
  .wrap-section {
    margin: 14px 0 6px;
    font-size: 12px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--secondary-text-color);
  }
  .wrap-split {
    height: 14px;
    border-radius: 7px;
  }
  .wrap-genres {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .wrap-genre {
    display: grid;
    grid-template-columns: minmax(90px, 36%) 1fr auto;
    align-items: center;
    gap: 10px;
  }
  .wrap-genre-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .wrap-genre-bar {
    height: 8px;
    border-radius: 4px;
    background: var(--tile-bg);
    overflow: hidden;
  }
  .wrap-genre-bar > span {
    display: block;
    height: 100%;
    border-radius: 4px;
    background: var(--c-accent);
  }
  .wrap-days {
    display: flex;
    align-items: flex-end;
    gap: 2px;
    height: 90px;
  }
  .wrap-day {
    flex: 1 1 0;
    min-width: 2px;
    border-radius: 2px;
    background: var(--c-shows);
  }
  .wrap-day.empty {
    background: var(--tile-bg);
  }
  .wrap-day.peak {
    background: var(--c-accent);
  }
  .wrap-axis {
    display: flex;
    justify-content: space-between;
    margin-top: 2px;
    font-size: 11px;
    color: var(--secondary-text-color);
  }
  .wrap-top {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .wrap-top-row {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .wrap-top-row img,
  .wrap-noposter {
    flex: none;
    width: 40px;
    height: 58px;
    border-radius: 6px;
    object-fit: cover;
    background: var(--tile-bg);
  }
  .wrap-noposter {
    display: grid;
    place-items: center;
    color: var(--secondary-text-color);
  }
  .wrap-tiles + .wrap-top {
    margin-top: 8px;
  }
  /* rows with an icon instead of a poster (games, the longest binge): as tall as their text */
  .wrap-top-row.slim {
    padding-top: 6px;
    padding-bottom: 6px;
  }
  .wrap-top-row.slim .wrap-noposter {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    --mdc-icon-size: 18px;
  }
  /* Refract can't be reached */
  ha-card.unreachable {
    padding: 8px 16px;
  }
  .unreachable-body {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 14px 8px;
    text-align: center;
    --mdc-icon-size: 40px;
  }
  .unreachable-body ha-icon {
    color: var(--secondary-text-color);
  }
  .unreachable-title {
    font-size: 16px;
    font-weight: 500;
  }
  .unreachable-text {
    max-width: 36em;
    font-size: 13px;
    line-height: 1.45;
    color: var(--secondary-text-color);
  }
  .unreachable-button {
    margin-top: 8px;
    padding: 6px 14px;
    border: 1px solid var(--c-accent);
    border-radius: 16px;
    background: none;
    color: var(--c-accent);
    font: inherit;
    font-size: 13px;
    cursor: pointer;
  }
  .unreachable-button:focus-visible {
    outline: 2px solid var(--c-accent);
    outline-offset: 2px;
  }
  /* single-section cards */
  ha-card.single {
    padding: 14px;
  }
  ha-card.single > .panel,
  ha-card.single > .next {
    flex: none;
    border: 0;
    padding: 0;
    background: none;
  }
  .single-title {
    margin-bottom: 8px;
    font-size: 16px;
    font-weight: 500;
  }
  ha-card.single-monthly_wrap:has(.wrap-pages) {
    padding: 0;
    overflow: hidden;
  }
  ha-card.single-monthly_wrap:has(.wrap-pages) > .single-title {
    padding: 14px 16px 0;
  }
  ha-card.single-monthly_wrap .wrap-pages {
    border-radius: 0;
  }

  /* monthly wrap as app-style pages */
  .wrap-pages {
    --p1: #6049ea;
    --p2: #5b46dc;
    --p3: #231d52;
    position: relative;
    display: flex;
    flex-direction: column;
    min-height: 560px;
    padding: 14px 16px 18px;
    border: 0;
    border-radius: 20px;
    overflow: hidden;
    color: #fff;
    background: linear-gradient(180deg, var(--p1) 0%, var(--p2) 52%, var(--p3) 100%);
    touch-action: pan-y;
    user-select: none;
    outline: none;
  }
  .wrap-pages:focus-visible {
    box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.75);
  }
  .wrap-pages.page-tastes {
    --p1: #cf1571;
    --p2: #b8307a;
    --p3: #3a1730;
  }
  .wrap-pages.page-patterns {
    --p1: #146e82;
    --p2: #0d6e88;
    --p3: #11333f;
  }
  .wrap-pages.page-moments {
    --p1: #8d5a06;
    --p2: #8a5a14;
    --p3: #35250f;
  }
  .wrap-pages .muted,
  .wrap-pages .pick-sub,
  .wrap-pages .pick-label,
  .wrap-pages .picks-foot,
  .wrap-pages .wrap-section,
  .wrap-pages .empty {
    color: rgba(255, 255, 255, 0.88);
  }
  /* the running month: light green, with a "so far" pill */
  .wrap-pages.partial,
  .wrap-pages.partial.page-tastes,
  .wrap-pages.partial.page-patterns,
  .wrap-pages.partial.page-moments {
    --p1: #24733d;
    --p2: #1c6b3c;
    --p3: #0f3320;
  }
  .wrap-sofar {
    display: inline-block;
    margin-inline-start: 8px;
    padding: 1px 9px;
    border-radius: 9px;
    background: rgba(255, 255, 255, 0.28);
    font-size: 10px;
    letter-spacing: 0.12em;
  }
  .wrap-day.future {
    opacity: 0.35;
  }
  /* blurred poster backdrops */
  .panel.next.has-backdrop {
    position: relative;
    overflow: hidden;
  }
  .panel.next .backdrop {
    position: absolute;
    inset: -30px;
    z-index: 0;
    background-size: cover;
    background-position: center 25%;
    filter: blur(28px) saturate(1.3);
    opacity: 0.24;
    pointer-events: none;
  }
  .panel.next.has-backdrop > :not(.backdrop) {
    position: relative;
    z-index: 1;
  }
  .wrap-backdrop {
    position: absolute;
    top: -30px;
    right: -50px;
    z-index: 0;
    width: 75%;
    height: 50%;
    border-radius: 50%;
    background-size: cover;
    background-position: center 25%;
    filter: blur(36px) saturate(1.4);
    opacity: 0.24;
    pointer-events: none;
  }
  /* year heatmap */
  .hm-layout {
    display: flex;
    gap: 6px;
  }
  .hm-rows {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding-top: 18px;
    font-size: 10px;
    line-height: 1;
    color: var(--secondary-text-color);
  }
  .hm-rows span {
    display: block;
    min-height: 8px;
  }
  .hm-main {
    flex: 1;
    min-width: 0;
  }
  .hm-scroll {
    overflow-x: auto;
    padding-bottom: 4px;
    scrollbar-width: thin;
  }
  .hm-months {
    display: grid;
    height: 14px;
    margin-bottom: 4px;
    font-size: 10px;
    line-height: 14px;
    color: var(--secondary-text-color);
  }
  .hm-months span {
    white-space: nowrap;
    overflow: visible;
  }
  .hm-inner {
    width: 100%;
  }
  .hm-grid {
    display: grid;
    grid-auto-flow: column;
    grid-template-rows: repeat(7, auto);
    gap: 2px;
  }
  .hm-grid .hm {
    align-self: start;
    justify-self: stretch;
  }
  .hm {
    display: block;
    aspect-ratio: 1;
    border-radius: 2px;
    background: var(--tile-bg);
  }
  .hm.future {
    background: transparent;
  }
  .hm.outside {
    opacity: 0.4;
  }
  .hm.l1 {
    background: color-mix(in srgb, var(--c-accent) 28%, var(--tile-bg));
  }
  .hm.l2 {
    background: color-mix(in srgb, var(--c-accent) 52%, var(--tile-bg));
  }
  .hm.l3 {
    background: color-mix(in srgb, var(--c-accent) 76%, var(--tile-bg));
  }
  .hm.l4 {
    background: var(--c-accent);
  }
  .hm-legend {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 3px;
    margin-top: 8px;
    font-size: 10px;
    color: var(--secondary-text-color);
  }
  .hm-legend .hm {
    width: 10px;
    height: 10px;
    aspect-ratio: auto;
  }
  .hm-legend span:first-child {
    margin-inline-end: 3px;
  }
  .hm-legend span:last-child {
    margin-inline-start: 3px;
  }
  .wrap-progress {
    display: flex;
    gap: 5px;
    margin-bottom: 14px;
    position: relative;
    z-index: 3;
  }
  .wrap-seg {
    flex: 1;
    height: 4px;
    padding: 0;
    border: 0;
    border-radius: 2px;
    background: rgba(255, 255, 255, 0.3);
    cursor: pointer;
  }
  .wrap-seg.done {
    background: #fff;
  }
  .wrap-brand {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 14px;
    font-weight: 600;
    position: relative;
    z-index: 3;
  }
  .wrap-brand-name {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    --mdc-icon-size: 22px;
  }
  .wrap-brand-user {
    font-weight: 400;
    color: rgba(255, 255, 255, 0.8);
  }
  .wrap-kicker-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    position: relative;
    z-index: 3;
  }
  .wrap-kicker {
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.82);
  }
  .wrap-pages .wrap-arrow,
  .wrap-pages .wrap-view {
    background: rgba(255, 255, 255, 0.18);
    color: #fff;
  }
  .wrap-title {
    margin: 4px 0 12px;
    font-size: 30px;
    font-weight: 700;
    line-height: 1.1;
    letter-spacing: -0.01em;
  }
  .wrap-insight {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 8px;
    padding: 12px 14px;
    border: 1px solid rgba(255, 255, 255, 0.22);
    border-radius: 14px;
    background: rgba(255, 255, 255, 0.12);
    font-size: 15px;
    --mdc-icon-size: 22px;
  }
  .wrap-insight ha-icon {
    flex: none;
    color: #ffd25e;
  }
  .wrap-body {
    position: relative;
    z-index: 1;
    flex: 1;
    display: flex;
    flex-direction: column;
  }
  .wrap-pages .wrap-hero {
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    margin: 0;
    padding: 8px 0 14px;
    text-align: center;
  }
  .wrap-pages .tile {
    background: rgba(255, 255, 255, 0.14);
    border: 1px solid rgba(255, 255, 255, 0.2);
    color: #fff;
  }
  .wrap-pages .value {
    color: #fff;
  }
  .wrap-pages .badge,
  .wrap-pages .badge.accent {
    background: rgba(255, 255, 255, 0.2);
    color: #fff;
  }
  .wrap-pages .wrap-hours {
    font-size: 84px;
    font-weight: 700;
    line-height: 1;
  }
  .wrap-pages .wrap-unit {
    font-size: 14px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.78);
  }
  .wrap-pages .wrap-genre-bar {
    background: rgba(255, 255, 255, 0.2);
  }
  .wrap-pages .wrap-genre-bar > span {
    background: #f4e9ee;
  }
  .wrap-pages .wrap-day {
    background: rgba(255, 255, 255, 0.88);
  }
  .wrap-pages .wrap-day.empty {
    background: rgba(255, 255, 255, 0.16);
  }
  .wrap-pages .wrap-day.peak {
    background: #ffc83d;
  }
  .wrap-pages .wrap-axis {
    color: rgba(255, 255, 255, 0.7);
  }
  .wrap-pages .swatch {
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.35);
  }
  /* the legends sit on the colored page, so they use the page's light text, not the grey theme text */
  .wrap-pages .legend-row {
    color: rgba(255, 255, 255, 0.92);
  }
  .wrap-pages .wrap-top-row {
    padding: 8px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 14px;
    background: rgba(255, 255, 255, 0.12);
  }
  .wrap-pages .wrap-noposter {
    background: rgba(255, 255, 255, 0.18);
    color: #fff;
  }
  .wrap-pages .pick-avatar {
    background: rgba(255, 255, 255, 0.2);
    color: #fff;
  }
  .wrap-tap {
    position: absolute;
    top: 150px;
    bottom: 0;
    z-index: 2;
    width: 28%;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .wrap-tap[hidden] {
    display: none;
  }
  .wrap-tap.prev {
    left: 0;
  }
  .wrap-tap.next {
    right: 0;
  }
  .picks-foot {
    margin-top: 12px;
    font-size: 12px;
    color: var(--secondary-text-color);
  }
  .picks-foot a {
    color: inherit;
  }
  .fun {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-top: 12px;
    padding: 8px 12px;
    border-radius: 12px;
    font-size: 14px;
    font-weight: 500;
    line-height: 1.35;
    background: color-mix(in srgb, var(--c-accent) 14%, transparent);
    color: var(--primary-text-color);
  }
  .fun ha-icon {
    --mdc-icon-size: 18px;
    flex: none;
    color: var(--c-accent);
  }

  /* panels */
  .grid {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }
  .panel {
    border: 1px solid var(--divider-color);
    border-radius: 12px;
    padding: 14px;
    min-width: 0;
  }
  .panel.streak,
  .panel.average {
    flex: 1 1 190px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .finish-pace {
    font-size: 13px;
    color: var(--secondary-text-color);
    margin: -4px 0 10px;
  }
  /* the line stretches with its panel (half the card on a wide screen, all of it on a phone) */
  .spark-wrap {
    position: relative;
    margin-top: 2px;
    color: var(--c-accent);
  }
  .spark {
    display: block;
    width: 100%;
    height: 32px;
    overflow: visible;
  }
  .spark-end {
    position: absolute;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
    transform: translate(-50%, -50%);
    pointer-events: none;
  }
  .metric {
    font-size: 32px;
    font-weight: 600;
    line-height: 1.15;
    font-variant-numeric: tabular-nums;
  }
  .metric .unit {
    font-size: 15px;
    font-weight: 400;
    color: var(--secondary-text-color);
  }
  .metric .approx {
    font-weight: 400;
    color: var(--secondary-text-color);
    margin-right: 2px;
  }
  .avg-mid {
    flex: 1;
    display: flex;
    align-items: center;
  }
  .avg-items {
    font-size: 13px;
    color: var(--secondary-text-color);
  }
  /* sits on the bottom row, level with the streak's "Longest: ..." line */
  .trend {
    font-size: 12px;
    line-height: 1.4;
    font-weight: 500;
    color: var(--secondary-text-color);
  }
  .trend.up {
    color: var(--success-color, #1b8a5a);
  }
  .trend.down {
    color: var(--error-color, #db4437);
  }
  .panel-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    margin-bottom: 8px;
  }
  .swatch {
    width: 10px;
    height: 10px;
    border-radius: 2px;
    flex: none;
  }
  .swatch.sm {
    width: 8px;
    height: 8px;
  }
  .legend-row span,
  .status-legend span {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  /* one pill: a single gradient (see blendedBar) so the colors flow into each other with no seams */
  .status-bar,
  .stack {
    height: 12px;
    border-radius: 6px;
  }
  .status-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
    margin-top: 10px;
    font-size: 12px;
    color: var(--secondary-text-color);
  }

  /* breakdown lists (library_style / watch_time_style: list) */
  .status-bar.spaced,
  .stack.spaced {
    margin-bottom: 6px;
  }
  .stat-row {
    display: grid;
    grid-template-columns: 10px 1fr auto 3.2em;
    align-items: center;
    column-gap: 12px;
    padding: 9px 0;
    font-size: 15px;
  }
  .stat-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
  }
  .stat-count {
    font-variant-numeric: tabular-nums;
    text-align: right;
  }
  .stat-pct {
    text-align: right;
    font-size: 13px;
    color: var(--secondary-text-color);
    font-variant-numeric: tabular-nums;
  }

  /* streak */
  .streak-foot {
    font-size: 12px;
    line-height: 1.4;
    color: var(--secondary-text-color);
  }
  /* the week spreads over the panel, up to a comfortable width */
  .dots {
    display: flex;
    justify-content: space-between;
    gap: 2px;
    max-width: 360px;
    margin: 6px 0 4px;
  }
  .dot-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    color: var(--secondary-text-color);
  }
  .dot-col.today {
    color: var(--primary-text-color);
    font-weight: 500;
  }
  .dot {
    width: 20px;
    height: 20px;
    box-sizing: border-box;
    border-radius: 50%;
    border: 2px solid var(--track);
  }
  .dot.filled {
    background: var(--c-accent);
    border-color: var(--c-accent);
  }
  .dot.open.today {
    border-style: dashed;
    border-color: var(--secondary-text-color);
  }

  /* still to finish */
  /* the total reuses the hero's .big numbers unchanged, so it looks exactly like Total watch time */
  .finish-big {
    margin-top: 4px;
  }
  .finish-rows {
    margin-top: 10px;
  }
  .finish-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 0;
  }
  .finish-row + .finish-row {
    border-top: 1px solid var(--divider-color);
  }
  .finish-name {
    font-size: 15px;
  }
  .finish-time {
    flex: none;
    font-size: 15px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  /* watch time */
  .watch-cols {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 10px;
  }
  .watch-col {
    flex: 1 1 110px;
    min-width: 0;
  }
  /* four kinds (with games) make two rows of two on a phone, and one row when the card is wide */
  .watch-cols.four .watch-col {
    flex-basis: 140px;
  }
  .watch-col .row {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--secondary-text-color);
  }
  .watch-col .value {
    font-size: 15px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }

  /* next up */
  .panel.next {
    border-color: var(--c-accent);
    display: flex;
    gap: 14px;
  }
  .next-body {
    flex: 1;
    min-width: 0;
  }
  .next-head {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 8px;
  }
  .next-main {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    margin-top: 6px;
  }
  .next-title {
    font-size: 18px;
    font-weight: 500;
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 4px 8px;
  }
  .next-title .year {
    font-size: 13px;
    font-weight: 400;
    color: var(--secondary-text-color);
  }
  .next-ep {
    font-size: 14px;
    color: var(--secondary-text-color);
    margin-top: 2px;
  }
  .progress {
    height: 6px;
    border-radius: 3px;
    background: var(--track);
    overflow: hidden;
  }
  .progress > span {
    display: block;
    height: 100%;
    background: var(--c-accent);
  }
  .next .progress {
    margin-top: 12px;
  }
  .poster {
    position: relative;
    flex: none;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--tile-bg);
    color: var(--secondary-text-color);
    font-weight: 600;
  }
  .poster.lg {
    width: 84px;
    height: 126px;
    border-radius: 10px;
    font-size: 32px;
  }
  .poster.sm {
    width: 28px;
    height: 42px;
    border-radius: 5px;
    font-size: 13px;
  }
  .poster img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .next-foot {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
    color: var(--secondary-text-color);
    margin-top: 6px;
  }
  .action {
    all: unset;
    cursor: pointer;
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 13px;
    padding: 6px 12px;
    border-radius: 8px;
    border: 1px solid var(--divider-color);
    color: var(--primary-text-color);
  }
  .action:hover {
    background: var(--tile-bg);
  }
  .action:focus-visible {
    outline: 2px solid var(--c-accent);
  }
  .action[data-state="confirm"] {
    border-color: var(--c-accent);
    color: var(--c-accent);
  }
  .action[data-state="busy"] {
    opacity: 0.6;
    pointer-events: none;
  }
  .action[data-state="error"] {
    border-color: var(--error-color, #db4437);
    color: var(--error-color, #db4437);
  }
  .action ha-icon {
    --mdc-icon-size: 16px;
  }
  .badge {
    font-size: 11px;
    line-height: 1.4;
    padding: 1px 8px;
    border-radius: 8px;
    white-space: nowrap;
    background: var(--tile-bg);
    color: var(--secondary-text-color);
  }
  .badge.accent {
    background: color-mix(in srgb, var(--c-accent) 16%, transparent);
    color: var(--c-accent);
  }
  .badge.warn {
    background: color-mix(in srgb, var(--c-watchlist) 22%, transparent);
    color: var(--warning-color, #b37400);
  }

  /* last 7 days */
  .bars {
    display: flex;
    gap: 8px;
    margin-top: 4px;
  }
  .day {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }
  .slot {
    height: 104px;
    width: 100%;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    gap: 4px;
  }
  .day-count {
    font-size: 12px;
    font-weight: 600;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .bar {
    align-self: stretch;
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .bar.empty {
    border-radius: 2px;
    background: var(--track);
  }
  .seg {
    min-height: 5px;
    border-radius: 6px;
  }
  .seg.shows {
    background: var(--c-shows);
  }
  .seg.movies {
    background: var(--c-movies);
  }
  .day-label {
    font-size: 12px;
    color: var(--secondary-text-color);
  }
  .day.today .day-label {
    color: var(--primary-text-color);
    font-weight: 600;
  }
  .legend-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 16px;
    margin-top: 12px;
    font-size: 13px;
    color: var(--secondary-text-color);
  }
  .legend-row span {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .legend-row b {
    color: var(--primary-text-color);
  }

  /* catch-up backlog */
  .catch-line {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 2px 10px;
    margin: 4px 0 12px;
  }
  .c-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 5px 0;
  }
  .c-row.pickable {
    margin: 0 -8px;
    padding: 5px 8px;
    border-radius: 10px;
    cursor: pointer;
  }
  .c-row.pickable:hover {
    background: color-mix(in srgb, var(--c-accent) 8%, transparent);
  }
  .c-row.pickable.selected {
    background: color-mix(in srgb, var(--c-accent) 16%, transparent);
  }
  .c-row.pickable:focus-visible {
    outline: 2px solid var(--c-accent);
  }
  .c-name {
    flex: 0 0 38%;
    min-width: 0;
    font-size: 14px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .c-row .progress {
    flex: 1;
    height: 8px;
    border-radius: 4px;
  }
  .c-count {
    flex: none;
    min-width: 28px;
    text-align: right;
    font-size: 14px;
    font-variant-numeric: tabular-nums;
  }
  .link {
    all: unset;
    cursor: pointer;
    display: inline-block;
    margin-top: 8px;
    font-size: 12px;
    color: var(--c-accent);
  }
  .link:focus-visible {
    outline: 2px solid var(--c-accent);
  }

  /* airing this week */
  .a-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 5px 0;
    font-size: 14px;
  }
  .a-day {
    flex: none;
    min-width: 52px;
    text-align: center;
    font-size: 12px;
    font-weight: 600;
    padding: 5px 0;
    border-radius: 8px;
    background: var(--tile-bg);
    color: var(--secondary-text-color);
  }
  .a-day.today {
    background: color-mix(in srgb, var(--c-accent) 16%, transparent);
    color: var(--c-accent);
  }
  .a-time {
    flex: none;
    font-size: 12px;
    color: var(--secondary-text-color);
    font-variant-numeric: tabular-nums;
  }
  .a-row .badge {
    flex: none;
  }
  .a-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* upcoming movies and games */
  .upcoming {
    --u-color: var(--c-movies);
  }
  .upcoming.games {
    --u-color: var(--c-games);
  }
  .u-count {
    font-size: 11px;
    padding: 2px 8px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--u-color) 18%, transparent);
    color: var(--primary-text-color);
  }
  .u-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .u-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 5px 8px 5px 5px;
    margin: 0 -5px;
    border-radius: 10px;
  }
  .u-row.soon {
    background: color-mix(in srgb, var(--u-color) 12%, transparent);
  }
  .u-cover {
    position: relative;
    flex: none;
    width: 38px;
    height: 56px;
    border-radius: 6px;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--tile-bg);
    color: var(--secondary-text-color);
    --mdc-icon-size: 22px;
  }
  .u-cover img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .u-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .u-title {
    font-size: 14px;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .u-sub {
    font-size: 12px;
    color: var(--secondary-text-color);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .u-when {
    flex: none;
    font-size: 12px;
    padding: 4px 9px;
    border-radius: 999px;
    background: var(--tile-bg);
    color: var(--primary-text-color);
    white-space: nowrap;
  }
  .u-row.soon .u-when {
    background: color-mix(in srgb, var(--u-color) 85%, #000);
    color: #fff;
    font-weight: 500;
  }

  .empty {
    padding: 8px 0;
    font-size: 14px;
    color: var(--secondary-text-color);
  }

  @container (max-width: 440px) {
    .big .num {
      font-size: 44px;
    }
    .c-name {
      flex-basis: 34%;
    }
    .poster.lg {
      width: 68px;
      height: 102px;
    }
    .last {
      max-width: 55%;
    }
  }
  /* respect "reduce motion": no transitions or animations, the bars just appear */
  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      transition: none !important;
      animation: none !important;
      scroll-behavior: auto !important;
    }
  }
`,Oe=F`
  .wrap {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  ha-alert {
    display: block;
  }
  .order {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 8px 12px 12px;
  }
  .order .hint {
    color: var(--secondary-text-color);
    font-size: 12px;
    padding-bottom: 6px;
  }
  .order-row {
    display: flex;
    align-items: center;
    border-bottom: 1px solid var(--divider-color);
  }
  .order-name {
    flex: 1;
    min-width: 0;
  }
  .order-reset {
    align-self: flex-start;
    margin-top: 8px;
    padding: 6px 12px;
    border: 1px solid var(--divider-color);
    border-radius: 8px;
    background: none;
    color: var(--primary-color);
    font: inherit;
    cursor: pointer;
  }
`;var tt=["actor","director","writer","decade","genre","country"],S=["hero","watch_time","library","still_to_finish","streak","average","last_7_days","top_picks","monthly_wrap","year_heatmap","next_up","catchup","airing","upcoming_movies","upcoming_games"];function pe(a){let e=[];if(Array.isArray(a))for(let t of a)S.includes(t)&&!e.includes(t)&&e.push(t);for(let t of S)e.includes(t)||e.push(t);return e}function le(a){let e=a??{};return e.section_order!==void 0&&e.section_order!==null||e.show_queue===!1||e.top_picks_items!==void 0&&e.top_picks_items!==null?!0:S.some(t=>e[`show_${t}`]===!1)}function Ne(a){let e=a?.layout;return e==="full"||e==="compact"||e==="custom"?e:le(a)?"custom":"full"}var G={layout:"full",library_style:"list",watch_time_style:"list",duration_format:"months",fun_stat:!0,fun_stat_mode:"rotate",queue_length:5,airing_length:5,upcoming_length:5,show_hero:!0,show_watch_time:!0,show_library:!0,show_still_to_finish:!0,show_streak:!0,show_average:!0,show_last_7_days:!0,show_top_picks:!0,show_monthly_wrap:!0,show_year_heatmap:!0,show_backdrops:!0,wrap_style:"pages",wrap_year:"auto",show_next_up:!0,show_catchup:!0,show_airing:!0,show_upcoming_movies:!0,show_upcoming_games:!0,top_picks_items:[...tt],show_posters:!0,show_actions:!1,confirm_actions:!0};var g={entity:"Refract entity",name:"Name (optional)",layout:"Layout",library_style:"Library style",watch_time_style:"Time spent style",duration_format:"Duration format",queue_length:"Catch-up rows",airing_length:"Airing rows",upcoming_length:"Upcoming rows",fun_stat:"Show fun stat",fun_stat_mode:"Fun stat",show_hero:"Watch time summary",show_watch_time:"Time spent",show_library:"Library",show_still_to_finish:"Still to finish",show_streak:"Streak",show_average:"Average per week",show_last_7_days:"Last 7 days",show_top_picks:"Most watched",show_monthly_wrap:"Monthly wrap",show_year_heatmap:"Year heatmap",show_backdrops:"Poster backdrops",wrap_style:"Monthly wrap style",wrap_year:"Yearly wrap",top_picks_items:"Most watched shows",show_next_up:"Next up",show_catchup:"Catch-up backlog",show_airing:"Airing this week",show_upcoming_movies:"Upcoming movies",show_upcoming_games:"Upcoming games",show_posters:"Posters",show_actions:"Show \u201CMark watched\u201D button",confirm_actions:"Ask before marking watched",color_movies:"Movies color",color_shows:"TV shows color",color_anime:"Anime color",color_games:"Games color",color_accent:"Accent color"},de={hero:g.show_hero,watch_time:g.show_watch_time,library:g.show_library,still_to_finish:g.show_still_to_finish,streak:g.show_streak,average:g.show_average,last_7_days:g.show_last_7_days,top_picks:g.show_top_picks,monthly_wrap:g.show_monthly_wrap,year_heatmap:g.show_year_heatmap,next_up:g.show_next_up,catchup:g.show_catchup,airing:g.show_airing,upcoming_movies:g.show_upcoming_movies,upcoming_games:g.show_upcoming_games},Ie={entity:"Pick any entity of your Refract account. The card finds the rest.",show_actions:"Needs an API key that can mark episodes watched.",show_posters:"Needs a TMDB API key in the Refract integration options. Game covers come from Steam.",show_upcoming_movies:"Needs a TMDB API key in the Refract integration options.",show_last_7_days:"Needs watch history turned on in the integration options.",show_top_picks:"Needs a TMDB API key in the Refract integration options.",show_monthly_wrap:"Needs watch history turned on in the integration options. Genres and firsts need a TMDB API key.",wrap_style:"App-style pages to swipe through, or compact tabs.",wrap_year:"When the wrap offers a Year view next to the months.",show_year_heatmap:"Needs watch history turned on in the integration options.",show_backdrops:"A blurred poster behind Next up and the moments page of the wrap. Needs posters (a TMDB API key).",top_picks_items:"Only for the Custom layout. Full shows all six, Compact hides this section.",show_average:"Needs watch history turned on in the integration options.",color_movies:"Hex color such as #2a78d6. Leave empty for the default."},p=(a,e)=>({value:a,label:e}),E=a=>({select:{mode:"dropdown",options:a}}),Me=(a,e=!1)=>[{name:"entity",required:!0,selector:{entity:{integration:Y,domain:"sensor"}}},{name:"name",selector:{text:{}}},{type:"grid",name:"",schema:[{name:"layout",selector:E([p("full","Full"),p("compact","Compact"),p("custom","Custom")])},{name:"duration_format",selector:E([p("months","Months, days and hours"),p("days_hours","Days and hours"),p("hours","Hours only"),p("auto","Automatic")])},{name:"watch_time_style",selector:E([p("bar","Compact bar"),p("list","Breakdown list")])},{name:"library_style",selector:E([p("bar","Compact bar"),p("list","Breakdown list")])},{name:"queue_length",selector:{number:{min:1,max:20,mode:"box"}}},{name:"airing_length",selector:{number:{min:1,max:20,mode:"box"}}},{name:"upcoming_length",selector:{number:{min:1,max:20,mode:"box"}}}]},...a?[{type:"expandable",name:"",title:"Sections",icon:"mdi:view-dashboard-outline",schema:[{type:"grid",name:"",schema:[{name:"show_hero",selector:{boolean:{}}},{name:"show_watch_time",selector:{boolean:{}}},{name:"show_library",selector:{boolean:{}}},{name:"show_still_to_finish",selector:{boolean:{}}},{name:"show_streak",selector:{boolean:{}}},{name:"show_average",selector:{boolean:{}}},{name:"show_last_7_days",selector:{boolean:{}}},{name:"show_top_picks",selector:{boolean:{}}},{name:"show_monthly_wrap",selector:{boolean:{}}},{name:"show_year_heatmap",selector:{boolean:{}}},{name:"show_next_up",selector:{boolean:{}}},{name:"show_catchup",selector:{boolean:{}}},{name:"show_airing",selector:{boolean:{}}},{name:"show_upcoming_movies",selector:{boolean:{}}},{name:"show_upcoming_games",selector:{boolean:{}}}]},{name:"top_picks_items",selector:{select:{multiple:!0,mode:"list",options:[p("actor","Actor"),p("director","Director"),p("writer","Writer"),p("decade","Decade"),p("genre","Genre"),p("country","Country")]}}}]}]:[],{name:"show_posters",selector:{boolean:{}}},{name:"show_backdrops",selector:{boolean:{}}},...e?[]:[{name:"wrap_style",selector:E([p("pages","App-style pages"),p("tabs","Tabs")])}],{name:"wrap_year",selector:E([p("auto","In December and January"),p("always","Always"),p("never","Never")])},{type:"expandable",name:"",title:"Fun stat",icon:"mdi:shimmer",schema:[{name:"fun_stat",selector:{boolean:{}}},{name:"fun_stat_mode",selector:E([p("rotate","Rotate daily"),p("months","Months of nonstop viewing"),p("workweeks","Full-time work weeks"),p("lotr","Lord of the Rings marathons"),p("flights","Flights around the world"),p("sleep","Nights of sleep"),p("movies","Average movies back to back"),p("seasons","Full TV seasons"),p("marathons","Marathons run"),p("moon","Trips to the Moon"),p("imdb","IMDb Top 250 runs")])}]},{type:"expandable",name:"",title:"Next up actions",icon:"mdi:gesture-tap-button",schema:[{name:"show_actions",selector:{boolean:{}}},{name:"confirm_actions",selector:{boolean:{}}}]},{type:"expandable",name:"",title:"Colors",icon:"mdi:palette-outline",schema:[{type:"grid",name:"",schema:[{name:"color_movies",selector:{text:{}}},{name:"color_shows",selector:{text:{}}},{name:"color_anime",selector:{text:{}}},{name:"color_games",selector:{text:{}}},{name:"color_accent",selector:{text:{}}}]}]}],Ue=a=>a.flatMap(e=>e.schema?Ue(e.schema):[e]),ot={hero:["duration_format","fun_stat","fun_stat_mode"],watch_time:["duration_format","watch_time_style"],library:["library_style"],still_to_finish:["duration_format"],streak:[],average:["duration_format"],last_7_days:[],top_picks:["top_picks_items"],monthly_wrap:["wrap_style","wrap_year","show_backdrops"],year_heatmap:[],next_up:["show_posters","show_backdrops","show_actions","confirm_actions"],catchup:["queue_length","show_posters"],airing:["airing_length"],upcoming_movies:["upcoming_length","show_posters"],upcoming_games:["upcoming_length","show_posters"]},w=class extends y{constructor(){super(...arguments);this._resetOrder=()=>this._setOrder([...S])}setConfig(t){this._config=t}render(){if(!this.hass||!this._config)return l;if(this.section)return this._sectionForm(this.section);let t=Ne(this._config),o={...G,...this._config,layout:t};this._config.show_queue!==void 0&&this._config.show_catchup===void 0&&(o.show_catchup=this._config.show_queue);let r=!!this._config.show_actions&&!this.hass.services?.[Y]?.mark_episode_watched,i=Me(t==="custom",t==="compact"),s=t==="custom"?i.findIndex(c=>c.title==="Sections")+1:i.length,n=c=>x`<ha-form
      .hass=${this.hass}
      .data=${o}
      .schema=${c}
      .computeLabel=${h=>g[h.name]??h.name}
      .computeHelper=${h=>Ie[h.name]}
      @value-changed=${this._valueChanged}
    ></ha-form>`;return x`<div class="wrap">
      ${n(i.slice(0,s))} ${t==="custom"?this._orderPanel():l}
      ${s<i.length?n(i.slice(s)):l}
      ${r?x`<ha-alert alert-type="warning">
            The button stays hidden until the <code>refract.mark_episode_watched</code> action is available. Check
            that your Refract API key allows marking episodes and movies as watched.
          </ha-alert>`:l}
    </div>`}_orderPanel(){let t=pe(this._config?.section_order),o=t.every((r,i)=>r===S[i]);return x`<ha-expansion-panel outlined header="Section order" .leftChevron=${!0}>
      <div class="order">
        <div class="hint">Use the arrows to move a section up or down. The header always stays on top.</div>
        ${t.map((r,i)=>x`<div class="order-row">
            <span class="order-name">${de[r]}</span>
            <ha-icon-button
              label="Move up"
              aria-label="Move ${de[r]} up"
              ?disabled=${i===0}
              @click=${()=>this._move(i,-1)}
              ><ha-icon icon="mdi:arrow-up"></ha-icon
            ></ha-icon-button>
            <ha-icon-button
              label="Move down"
              aria-label="Move ${de[r]} down"
              ?disabled=${i===t.length-1}
              @click=${()=>this._move(i,1)}
              ><ha-icon icon="mdi:arrow-down"></ha-icon
            ></ha-icon-button>
          </div>`)}
        ${o?l:x`<button class="order-reset" @click=${this._resetOrder}>Reset to default order</button>`}
      </div>
    </ha-expansion-panel>`}_move(t,o){let r=pe(this._config?.section_order),i=t+o;i<0||i>=r.length||([r[t],r[i]]=[r[i],r[t]],this._setOrder(r))}_setOrder(t){if(!this._config)return;let o={...this._config};t.every((r,i)=>r===S[i])?delete o.section_order:o.section_order=t,this._config=o,this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:o},bubbles:!0,composed:!0}))}_sectionForm(t){let o={...G,...this._config},r=new Map(Ue(Me(!0)).map(n=>[n.name,n])),i=["entity","name",...ot[t]].map(n=>r.get(n)).filter(Boolean),s=t==="next_up"&&!!this._config?.show_actions&&!this.hass.services?.[Y]?.mark_episode_watched;return x`<div class="wrap">
      <ha-form
        .hass=${this.hass}
        .data=${o}
        .schema=${i}
        .computeLabel=${n=>g[n.name]??n.name}
        .computeHelper=${n=>Ie[n.name]}
        @value-changed=${this._valueChanged}
      ></ha-form>
      ${s?x`<ha-alert alert-type="warning">
            The button stays hidden until the <code>refract.mark_episode_watched</code> action is available. Check
            that your Refract API key allows marking episodes and movies as watched.
          </ha-alert>`:l}
    </div>`}_valueChanged(t){if(t.stopPropagation(),!this._config)return;let o=t.detail.value,r=G,i={type:this._config.type};for(let[n,c]of Object.entries(o))c===""||c===void 0||c===null||n in r&&(c===r[n]||Array.isArray(c)&&JSON.stringify(c)===JSON.stringify(r[n]))||(i[n]=c);delete i.streak_style,delete i.show_streak_toggle,delete i.show_queue;let s=this._config;for(let n of["device_id","config_entry_id","entities","section_order"])s[n]!==void 0&&i[n]===void 0&&(i[n]=s[n]);!this.section&&i.layout===void 0&&o.layout==="full"&&le(i)&&(i.layout="full"),this._config=i,this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:i},bubbles:!0,composed:!0}))}};w.styles=Oe,R([j({attribute:!1})],w.prototype,"hass",2),R([Re()],w.prototype,"_config",2),R([j({attribute:!1})],w.prototype,"section",2),w=R([ce(Te)],w);var he=class extends w{};ce(Pe)(he);export{he as RefractSectionCardEditor,w as RefractStatsCardEditor};
