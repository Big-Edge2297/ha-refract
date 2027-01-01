var qa=Object.defineProperty;var Ka=Object.getOwnPropertyDescriptor;var J=(s,a,e,i)=>{for(var t=i>1?void 0:i?Ka(a,e):a,n=s.length-1,r;n>=0;n--)(r=s[n])&&(t=(i?r(a,e,t):r(t))||t);return i&&t&&qa(a,e,t),t};var Ie=globalThis,Oe=Ie.ShadowRoot&&(Ie.ShadyCSS===void 0||Ie.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,rt=Symbol(),Ct=new WeakMap,xe=class{constructor(a,e,i){if(this._$cssResult$=!0,i!==rt)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=a,this.t=e}get styleSheet(){let a=this.o,e=this.t;if(Oe&&a===void 0){let i=e!==void 0&&e.length===1;i&&(a=Ct.get(e)),a===void 0&&((this.o=a=new CSSStyleSheet).replaceSync(this.cssText),i&&Ct.set(e,a))}return a}toString(){return this.cssText}},It=s=>new xe(typeof s=="string"?s:s+"",void 0,rt),Fe=(s,...a)=>{let e=s.length===1?s[0]:a.reduce((i,t,n)=>i+(r=>{if(r._$cssResult$===!0)return r.cssText;if(typeof r=="number")return r;throw Error("Value passed to 'css' function must be a 'css' function result: "+r+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(t)+s[n+1],s[0]);return new xe(e,s,rt)},Ot=(s,a)=>{if(Oe)s.adoptedStyleSheets=a.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of a){let i=document.createElement("style"),t=Ie.litNonce;t!==void 0&&i.setAttribute("nonce",t),i.textContent=e.cssText,s.appendChild(i)}},ot=Oe?s=>s:s=>s instanceof CSSStyleSheet?(a=>{let e="";for(let i of a.cssRules)e+=i.cssText;return It(e)})(s):s;var{is:Va,defineProperty:Ya,getOwnPropertyDescriptor:Ja,getOwnPropertyNames:Za,getOwnPropertySymbols:Xa,getPrototypeOf:Qa}=Object,Ue=globalThis,Ft=Ue.trustedTypes,ei=Ft?Ft.emptyScript:"",ti=Ue.reactiveElementPolyfillSupport,$e=(s,a)=>s,Te={toAttribute(s,a){switch(a){case Boolean:s=s?ei:null;break;case Object:case Array:s=s==null?s:JSON.stringify(s)}return s},fromAttribute(s,a){let e=s;switch(a){case Boolean:e=s!==null;break;case Number:e=s===null?null:Number(s);break;case Object:case Array:try{e=JSON.parse(s)}catch{e=null}}return e}},We=(s,a)=>!Va(s,a),Ut={attribute:!0,type:String,converter:Te,reflect:!1,useDefault:!1,hasChanged:We};Symbol.metadata??=Symbol("metadata"),Ue.litPropertyMetadata??=new WeakMap;var ie=class extends HTMLElement{static addInitializer(a){this._$Ei(),(this.l??=[]).push(a)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(a,e=Ut){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(a)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(a,e),!e.noAccessor){let i=Symbol(),t=this.getPropertyDescriptor(a,i,e);t!==void 0&&Ya(this.prototype,a,t)}}static getPropertyDescriptor(a,e,i){let{get:t,set:n}=Ja(this.prototype,a)??{get(){return this[e]},set(r){this[e]=r}};return{get:t,set(r){let p=t?.call(this);n?.call(this,r),this.requestUpdate(a,p,i)},configurable:!0,enumerable:!0}}static getPropertyOptions(a){return this.elementProperties.get(a)??Ut}static _$Ei(){if(this.hasOwnProperty($e("elementProperties")))return;let a=Qa(this);a.finalize(),a.l!==void 0&&(this.l=[...a.l]),this.elementProperties=new Map(a.elementProperties)}static finalize(){if(this.hasOwnProperty($e("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty($e("properties"))){let e=this.properties,i=[...Za(e),...Xa(e)];for(let t of i)this.createProperty(t,e[t])}let a=this[Symbol.metadata];if(a!==null){let e=litPropertyMetadata.get(a);if(e!==void 0)for(let[i,t]of e)this.elementProperties.set(i,t)}this._$Eh=new Map;for(let[e,i]of this.elementProperties){let t=this._$Eu(e,i);t!==void 0&&this._$Eh.set(t,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(a){let e=[];if(Array.isArray(a)){let i=new Set(a.flat(1/0).reverse());for(let t of i)e.unshift(ot(t))}else a!==void 0&&e.push(ot(a));return e}static _$Eu(a,e){let i=e.attribute;return i===!1?void 0:typeof i=="string"?i:typeof a=="string"?a.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(a=>this.enableUpdating=a),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(a=>a(this))}addController(a){(this._$EO??=new Set).add(a),this.renderRoot!==void 0&&this.isConnected&&a.hostConnected?.()}removeController(a){this._$EO?.delete(a)}_$E_(){let a=new Map,e=this.constructor.elementProperties;for(let i of e.keys())this.hasOwnProperty(i)&&(a.set(i,this[i]),delete this[i]);a.size>0&&(this._$Ep=a)}createRenderRoot(){let a=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Ot(a,this.constructor.elementStyles),a}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(a=>a.hostConnected?.())}enableUpdating(a){}disconnectedCallback(){this._$EO?.forEach(a=>a.hostDisconnected?.())}attributeChangedCallback(a,e,i){this._$AK(a,i)}_$ET(a,e){let i=this.constructor.elementProperties.get(a),t=this.constructor._$Eu(a,i);if(t!==void 0&&i.reflect===!0){let n=(i.converter?.toAttribute!==void 0?i.converter:Te).toAttribute(e,i.type);this._$Em=a,n==null?this.removeAttribute(t):this.setAttribute(t,n),this._$Em=null}}_$AK(a,e){let i=this.constructor,t=i._$Eh.get(a);if(t!==void 0&&this._$Em!==t){let n=i.getPropertyOptions(t),r=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:Te;this._$Em=t;let p=r.fromAttribute(e,n.type);this[t]=p??this._$Ej?.get(t)??p,this._$Em=null}}requestUpdate(a,e,i,t=!1,n){if(a!==void 0){let r=this.constructor;if(t===!1&&(n=this[a]),i??=r.getPropertyOptions(a),!((i.hasChanged??We)(n,e)||i.useDefault&&i.reflect&&n===this._$Ej?.get(a)&&!this.hasAttribute(r._$Eu(a,i))))return;this.C(a,e,i)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(a,e,{useDefault:i,reflect:t,wrapped:n},r){i&&!(this._$Ej??=new Map).has(a)&&(this._$Ej.set(a,r??e??this[a]),n!==!0||r!==void 0)||(this._$AL.has(a)||(this.hasUpdated||i||(e=void 0),this._$AL.set(a,e)),t===!0&&this._$Em!==a&&(this._$Eq??=new Set).add(a))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let a=this.scheduleUpdate();return a!=null&&await a,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[t,n]of this._$Ep)this[t]=n;this._$Ep=void 0}let i=this.constructor.elementProperties;if(i.size>0)for(let[t,n]of i){let{wrapped:r}=n,p=this[t];r!==!0||this._$AL.has(t)||p===void 0||this.C(t,void 0,n,p)}}let a=!1,e=this._$AL;try{a=this.shouldUpdate(e),a?(this.willUpdate(e),this._$EO?.forEach(i=>i.hostUpdate?.()),this.update(e)):this._$EM()}catch(i){throw a=!1,this._$EM(),i}a&&this._$AE(e)}willUpdate(a){}_$AE(a){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(a)),this.updated(a)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(a){return!0}update(a){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(a){}firstUpdated(a){}};ie.elementStyles=[],ie.shadowRootOptions={mode:"open"},ie[$e("elementProperties")]=new Map,ie[$e("finalized")]=new Map,ti?.({ReactiveElement:ie}),(Ue.reactiveElementVersions??=[]).push("2.1.2");var ht=globalThis,Wt=s=>s,Le=ht.trustedTypes,Lt=Le?Le.createPolicy("lit-html",{createHTML:s=>s}):void 0,Vt="$lit$",oe=`lit$${Math.random().toFixed(9).slice(2)}$`,Yt="?"+oe,ai=`<${Yt}>`,le=document,Ae=()=>le.createComment(""),Se=s=>s===null||typeof s!="object"&&typeof s!="function",gt=Array.isArray,ii=s=>gt(s)||typeof s?.[Symbol.iterator]=="function",pt=`[ 	
\f\r]`,ze=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Bt=/-->/g,Ht=/>/g,ce=RegExp(`>|${pt}(?:([^\\s"'>=/]+)(${pt}*=${pt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Gt=/'/g,qt=/"/g,Jt=/^(?:script|style|textarea|title)$/i,wt=s=>(a,...e)=>({_$litType$:s,strings:a,values:e}),d=wt(1),Pi=wt(2),Ci=wt(3),se=Symbol.for("lit-noChange"),m=Symbol.for("lit-nothing"),Kt=new WeakMap,de=le.createTreeWalker(le,129);function Zt(s,a){if(!gt(s)||!s.hasOwnProperty("raw"))throw Error("invalid template strings array");return Lt!==void 0?Lt.createHTML(a):a}var si=(s,a)=>{let e=s.length-1,i=[],t,n=a===2?"<svg>":a===3?"<math>":"",r=ze;for(let p=0;p<e;p++){let o=s[p],h,l,u=-1,k=0;for(;k<o.length&&(r.lastIndex=k,l=r.exec(o),l!==null);)k=r.lastIndex,r===ze?l[1]==="!--"?r=Bt:l[1]!==void 0?r=Ht:l[2]!==void 0?(Jt.test(l[2])&&(t=RegExp("</"+l[2],"g")),r=ce):l[3]!==void 0&&(r=ce):r===ce?l[0]===">"?(r=t??ze,u=-1):l[1]===void 0?u=-2:(u=r.lastIndex-l[2].length,h=l[1],r=l[3]===void 0?ce:l[3]==='"'?qt:Gt):r===qt||r===Gt?r=ce:r===Bt||r===Ht?r=ze:(r=ce,t=void 0);let v=r===ce&&s[p+1].startsWith("/>")?" ":"";n+=r===ze?o+ai:u>=0?(i.push(h),o.slice(0,u)+Vt+o.slice(u)+oe+v):o+oe+(u===-2?p:v)}return[Zt(s,n+(s[e]||"<?>")+(a===2?"</svg>":a===3?"</math>":"")),i]},Me=class s{constructor({strings:a,_$litType$:e},i){let t;this.parts=[];let n=0,r=0,p=a.length-1,o=this.parts,[h,l]=si(a,e);if(this.el=s.createElement(h,i),de.currentNode=this.el.content,e===2||e===3){let u=this.el.content.firstChild;u.replaceWith(...u.childNodes)}for(;(t=de.nextNode())!==null&&o.length<p;){if(t.nodeType===1){if(t.hasAttributes())for(let u of t.getAttributeNames())if(u.endsWith(Vt)){let k=l[r++],v=t.getAttribute(u).split(oe),z=/([.?@])?(.*)/.exec(k);o.push({type:1,index:n,name:z[2],strings:v,ctor:z[1]==="."?dt:z[1]==="?"?lt:z[1]==="@"?ut:ge}),t.removeAttribute(u)}else u.startsWith(oe)&&(o.push({type:6,index:n}),t.removeAttribute(u));if(Jt.test(t.tagName)){let u=t.textContent.split(oe),k=u.length-1;if(k>0){t.textContent=Le?Le.emptyScript:"";for(let v=0;v<k;v++)t.append(u[v],Ae()),de.nextNode(),o.push({type:2,index:++n});t.append(u[k],Ae())}}}else if(t.nodeType===8)if(t.data===Yt)o.push({type:2,index:n});else{let u=-1;for(;(u=t.data.indexOf(oe,u+1))!==-1;)o.push({type:7,index:n}),u+=oe.length-1}n++}}static createElement(a,e){let i=le.createElement("template");return i.innerHTML=a,i}};function he(s,a,e=s,i){if(a===se)return a;let t=i!==void 0?e._$Co?.[i]:e._$Cl,n=Se(a)?void 0:a._$litDirective$;return t?.constructor!==n&&(t?._$AO?.(!1),n===void 0?t=void 0:(t=new n(s),t._$AT(s,e,i)),i!==void 0?(e._$Co??=[])[i]=t:e._$Cl=t),t!==void 0&&(a=he(s,t._$AS(s,a.values),t,i)),a}var ct=class{constructor(a,e){this._$AV=[],this._$AN=void 0,this._$AD=a,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(a){let{el:{content:e},parts:i}=this._$AD,t=(a?.creationScope??le).importNode(e,!0);de.currentNode=t;let n=de.nextNode(),r=0,p=0,o=i[0];for(;o!==void 0;){if(r===o.index){let h;o.type===2?h=new De(n,n.nextSibling,this,a):o.type===1?h=new o.ctor(n,o.name,o.strings,this,a):o.type===6&&(h=new mt(n,this,a)),this._$AV.push(h),o=i[++p]}r!==o?.index&&(n=de.nextNode(),r++)}return de.currentNode=le,t}p(a){let e=0;for(let i of this._$AV)i!==void 0&&(i.strings!==void 0?(i._$AI(a,i,e),e+=i.strings.length-2):i._$AI(a[e])),e++}},De=class s{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(a,e,i,t){this.type=2,this._$AH=m,this._$AN=void 0,this._$AA=a,this._$AB=e,this._$AM=i,this.options=t,this._$Cv=t?.isConnected??!0}get parentNode(){let a=this._$AA.parentNode,e=this._$AM;return e!==void 0&&a?.nodeType===11&&(a=e.parentNode),a}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(a,e=this){a=he(this,a,e),Se(a)?a===m||a==null||a===""?(this._$AH!==m&&this._$AR(),this._$AH=m):a!==this._$AH&&a!==se&&this._(a):a._$litType$!==void 0?this.$(a):a.nodeType!==void 0?this.T(a):ii(a)?this.k(a):this._(a)}O(a){return this._$AA.parentNode.insertBefore(a,this._$AB)}T(a){this._$AH!==a&&(this._$AR(),this._$AH=this.O(a))}_(a){this._$AH!==m&&Se(this._$AH)?this._$AA.nextSibling.data=a:this.T(le.createTextNode(a)),this._$AH=a}$(a){let{values:e,_$litType$:i}=a,t=typeof i=="number"?this._$AC(a):(i.el===void 0&&(i.el=Me.createElement(Zt(i.h,i.h[0]),this.options)),i);if(this._$AH?._$AD===t)this._$AH.p(e);else{let n=new ct(t,this),r=n.u(this.options);n.p(e),this.T(r),this._$AH=n}}_$AC(a){let e=Kt.get(a.strings);return e===void 0&&Kt.set(a.strings,e=new Me(a)),e}k(a){gt(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,i,t=0;for(let n of a)t===e.length?e.push(i=new s(this.O(Ae()),this.O(Ae()),this,this.options)):i=e[t],i._$AI(n),t++;t<e.length&&(this._$AR(i&&i._$AB.nextSibling,t),e.length=t)}_$AR(a=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);a!==this._$AB;){let i=Wt(a).nextSibling;Wt(a).remove(),a=i}}setConnected(a){this._$AM===void 0&&(this._$Cv=a,this._$AP?.(a))}},ge=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(a,e,i,t,n){this.type=1,this._$AH=m,this._$AN=void 0,this.element=a,this.name=e,this._$AM=t,this.options=n,i.length>2||i[0]!==""||i[1]!==""?(this._$AH=Array(i.length-1).fill(new String),this.strings=i):this._$AH=m}_$AI(a,e=this,i,t){let n=this.strings,r=!1;if(n===void 0)a=he(this,a,e,0),r=!Se(a)||a!==this._$AH&&a!==se,r&&(this._$AH=a);else{let p=a,o,h;for(a=n[0],o=0;o<n.length-1;o++)h=he(this,p[i+o],e,o),h===se&&(h=this._$AH[o]),r||=!Se(h)||h!==this._$AH[o],h===m?a=m:a!==m&&(a+=(h??"")+n[o+1]),this._$AH[o]=h}r&&!t&&this.j(a)}j(a){a===m?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,a??"")}},dt=class extends ge{constructor(){super(...arguments),this.type=3}j(a){this.element[this.name]=a===m?void 0:a}},lt=class extends ge{constructor(){super(...arguments),this.type=4}j(a){this.element.toggleAttribute(this.name,!!a&&a!==m)}},ut=class extends ge{constructor(a,e,i,t,n){super(a,e,i,t,n),this.type=5}_$AI(a,e=this){if((a=he(this,a,e,0)??m)===se)return;let i=this._$AH,t=a===m&&i!==m||a.capture!==i.capture||a.once!==i.once||a.passive!==i.passive,n=a!==m&&(i===m||t);t&&this.element.removeEventListener(this.name,this,i),n&&this.element.addEventListener(this.name,this,a),this._$AH=a}handleEvent(a){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,a):this._$AH.handleEvent(a)}},mt=class{constructor(a,e,i){this.element=a,this.type=6,this._$AN=void 0,this._$AM=e,this.options=i}get _$AU(){return this._$AM._$AU}_$AI(a){he(this,a)}};var ni=ht.litHtmlPolyfillSupport;ni?.(Me,De),(ht.litHtmlVersions??=[]).push("3.3.3");var Xt=(s,a,e)=>{let i=e?.renderBefore??a,t=i._$litPart$;if(t===void 0){let n=e?.renderBefore??null;i._$litPart$=t=new De(a.insertBefore(Ae(),n),n,void 0,e??{})}return t._$AI(s),t};var ft=globalThis,pe=class extends ie{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let a=super.createRenderRoot();return this.renderOptions.renderBefore??=a.firstChild,a}update(a){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(a),this._$Do=Xt(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return se}};pe._$litElement$=!0,pe.finalized=!0,ft.litElementHydrateSupport?.({LitElement:pe});var ri=ft.litElementPolyfillSupport;ri?.({LitElement:pe});(ft.litElementVersions??=[]).push("4.2.2");var oi={attribute:!0,type:String,converter:Te,reflect:!1,hasChanged:We},pi=(s=oi,a,e)=>{let{kind:i,metadata:t}=e,n=globalThis.litPropertyMetadata.get(t);if(n===void 0&&globalThis.litPropertyMetadata.set(t,n=new Map),i==="setter"&&((s=Object.create(s)).wrapped=!0),n.set(e.name,s),i==="accessor"){let{name:r}=e;return{set(p){let o=a.get.call(this);a.set.call(this,p),this.requestUpdate(r,o,s,!0,p)},init(p){return p!==void 0&&this.C(r,void 0,s,p),p}}}if(i==="setter"){let{name:r}=e;return function(p){let o=this[r];a.call(this,p),this.requestUpdate(r,o,s,!0,p)}}throw Error("Unsupported decorator location: "+i)};function Be(s){return(a,e)=>typeof e=="object"?pi(s,a,e):((i,t,n)=>{let r=t.hasOwnProperty(n);return t.constructor.createProperty(n,i),r?Object.getOwnPropertyDescriptor(t,n):void 0})(s,a,e)}function ee(s){return Be({...s,state:!0,attribute:!1})}var Ge=s=>a=>{if(customElements.get(s)){console.warn(`[refract-stats-card] <${s}> is already registered, probably by the standalone HACS card. Remove that copy to use the card that ships with the Refract integration.`);return}try{customElements.define(s,a)}catch(e){let i=e;console.warn(`[refract-stats-card] <${s}> could not be registered (${i?.name??"error"}: ${i?.message??e}); another copy of the card is probably loaded.`)}};var Ee="refract-stats-card",Qt="refract-section-card-editor",qe="refract-stats-card-editor",we="refract",yt="https://github.com/Big-Edge2297/ha-refract/blob/main/docs/dashboard-card.md",fe="0.15.1",Ke=["library_total","completed","in_progress","watchlist","up_to_date","movies","tv_shows","anime","last_watched","shows_waiting","next_up","username","catch_up","last_7_days","average_per_week","airing_this_week","upcoming_episodes","upcoming_movies","upcoming_games","top_picks","monthly_wrap","still_to_finish","stats_anime_episodes_watched","stats_anime_titles","stats_games_played","stats_games_play_minutes","stats_movies_watched","stats_shows_episodes_watched","stats_shows_titles","stats_streak_current_days","stats_streak_longest_days","stats_watch_time_anime_minutes","stats_watch_time_movies_minutes","stats_watch_time_shows_minutes","stats_watch_time_total_minutes"];var ea;function Ve(){return customElements.get(qe)?Promise.resolve():ea??=import(new URL(`./refract-card-editor.js?v=${fe}`,import.meta.url).href).catch(s=>{throw ea=void 0,s})}var ta={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},aa=s=>(...a)=>({_$litDirective$:s,values:a}),Ye=class{constructor(a){}get _$AU(){return this._$AM._$AU}_$AT(a,e,i){this._$Ct=a,this._$AM=e,this._$Ci=i}_$AS(a,e){return this.update(a,e)}update(a,e){return this.render(...e)}};var ia="important",ci=" !"+ia,G=aa(class extends Ye{constructor(s){if(super(s),s.type!==ta.ATTRIBUTE||s.name!=="style"||s.strings?.length>2)throw Error("The `styleMap` directive must be used in the `style` attribute and must be the only part in the attribute.")}render(s){return Object.keys(s).reduce((a,e)=>{let i=s[e];return i==null?a:a+`${e=e.includes("-")?e:e.replace(/(?:^(webkit|moz|ms|o)|)(?=[A-Z])/g,"-$&").toLowerCase()}:${i};`},"")}update(s,[a]){let{style:e}=s.element;if(this.ft===void 0)return this.ft=new Set(Object.keys(a)),this.render(a);for(let i of this.ft)a[i]==null&&(this.ft.delete(i),i.includes("-")?e.removeProperty(i):e[i]=null);for(let i in a){let t=a[i];if(t!=null){this.ft.add(i);let n=typeof t=="string"&&t.endsWith(ci);i.includes("-")||n?e.setProperty(i,n?t.slice(0,-11):t,n?ia:""):e[i]=t}}return se}});var di=[...Ke].sort((s,a)=>a.length-s.length),sa=new Set(Ke),Je={most_watched:"top_picks"},li=Object.keys(Je).sort((s,a)=>a.length-s.length);function na(s){for(let a of di){if(s===a)return{key:a,prefix:""};if(s.endsWith(`_${a}`))return{key:a,prefix:s.slice(0,s.length-a.length)}}for(let a of li){if(s===a)return{key:Je[a],prefix:""};if(s.endsWith(`_${a}`))return{key:Je[a],prefix:s.slice(0,s.length-a.length)}}}var ra=s=>s.slice(s.indexOf(".")+1);function oa(s,a){let e={entities:{}},i=s.entities,t=a.entity;if(e.deviceId=a.device_id,t&&i?.[t]?.device_id&&(e.deviceId=i[t].device_id),e.deviceId&&i)for(let[n,r]of Object.entries(i)){if(r.device_id!==e.deviceId||!n.startsWith("sensor.")||r.platform&&r.platform!==we)continue;let p=r.translation_key&&sa.has(r.translation_key)?r.translation_key:void 0,o=p?{key:p,prefix:void 0}:na(ra(n));o&&(e.entities[o.key]||(e.entities[o.key]=n),e.prefix===void 0&&o.prefix!==void 0&&(e.prefix=o.prefix))}if(t){let n=na(ra(t));if(n){e.prefix??=n.prefix;for(let r of Ke){let p=`sensor.${n.prefix}${r}`;!e.entities[r]&&s.states[p]&&(e.entities[r]=p)}for(let[r,p]of Object.entries(Je)){let o=`sensor.${n.prefix}${r}`;!e.entities[p]&&s.states[o]&&(e.entities[p]=o)}}}for(let[n,r]of Object.entries(a.entities??{}))sa.has(n)&&typeof r=="string"&&(e.entities[n]=r);return e}function pa(s){if(!s)return{main:"Refract"};let a=s.match(/^(.*?)\s*\(([^)]*)\)\s*$/);return a&&a[1]?{main:a[1],sub:a[2]||void 0}:{main:s}}function ca(s,a){let e=a.deviceId?s.devices?.[a.deviceId]:void 0,i=e?.name_by_user||e?.name;if(i)return i;for(let t of Object.values(a.entities)){let r=s.states[t]?.attributes?.friendly_name?.match(/^(.*?\([^)]*\))/);if(r)return r[1]}}var ui=()=>new URL(`./flags.woff2?v=${fe}`,import.meta.url).href,mi="Twemoji Country Flags",da="refract-flag-font";function vt(s=document){if(!s.head||s.getElementById(da))return;let a=s.createElement("style");a.id=da,a.textContent=`@font-face{font-family:"${mi}";font-display:swap;unicode-range:U+1F1E6-1F1FF,U+1F3F4,U+E0062-E007F;src:url(${ui()}) format("woff2")}`,s.head.appendChild(a)}function Ze(s){return s&&/^[A-Za-z]{2}$/.test(s)?String.fromCodePoint(...[...s.toUpperCase()].map(a=>127462+a.charCodeAt(0)-65)):void 0}var la={"card.name":"Refract-Statistiken","card.description":"Wiedergabezeit, Bibliothek, Streak und was du als N\xE4chstes ansehen kannst \u2013 aus deinem Refract-Konto.","empty.no_entity":"W\xE4hle eine Refract-Entit\xE4t, um zu starten.","empty.not_found":"F\xFCr {entity} wurden keine Refract-Entit\xE4ten gefunden.","empty.nothing_up_next":"Nichts als N\xE4chstes. F\xFCge eine Serie hinzu oder markiere eine Folge als gesehen.","hero.total":"Gesamte Wiedergabezeit","hero.titles":"Titel","hero.movies":"Filme","hero.tv_shows":"Serien","hero.anime":"Anime","hero.games":"Spiele","hero.episodes":"Folgen","unit.month":"Monate","unit.month_one":"Monat","unit.day":"Tage","unit.day_one":"Tag","unit.hour":"Stunden","unit.hour_one":"Stunde","unit.min":"Min.","unit.h":"h","header.last_watched":"Zuletzt gesehen","library.title":"Bibliothek","library.titles":"Titel","library.movies":"Filme","library.shows":"Serien","library.anime":"Anime","status.completed":"Gesehen","status.up_to_date":"Auf dem neuesten Stand","status.watchlist":"Geplant","status.in_progress":"Wird geschaut","status.on_hold":"Pausiert","status.dropped":"Abgebrochen","status.other":"Sonstige","watch.title":"Verbrachte Zeit","finish.title":"Noch zu schauen","finish.none":"Nichts mehr offen","finish.movies":"{n} Filme \xFCbrig","finish.movies_one":"1 Film \xFCbrig","finish.shows":"{n} Serien \xFCbrig","finish.shows_one":"1 Serie \xFCbrig","finish.anime":"{n} Anime \xFCbrig","finish.anime_one":"1 Anime \xFCbrig","streak.title":"Streak","streak.longest":"L\xE4ngste: {n} {unit}","streak.best":"Rekord {n}","streak.still_time":"heute noch Zeit","streak.none":"Keine aktive Streak","next.title":"Als N\xE4chstes","next.progress":"{watched} von {aired} ausgestrahlten Folgen","next.remaining":"{n} \xFCbrig","next.mark":"Als gesehen markieren","next.confirm":"Als gesehen markieren?","next.busy":"Wird markiert \u2026","next.done":"Markiert","next.error":"Markieren fehlgeschlagen","avg.title":"Durchschnitt pro Woche","avg.vs_previous":"gg\xFC. den letzten 4 Wochen","avg.estimated":"Gesch\xE4tzt anhand deiner durchschnittlichen Laufzeit","avg.items_unit":"pro Woche","avg.items_line":"{n} Folgen und Filme pro Woche","avg.items_line_one":"1 Folge oder Film pro Woche","days7.title":"Letzte 7 Tage","days7.busiest":"Aktivster Tag \xB7 {day}","days7.episodes":"Folgen","days7.movies":"Filme","days7.none":"In den letzten 7 Tagen nichts geschaut","catchup.title":"Nachholbedarf","catchup.pick":"{title} unter \u201EAls N\xE4chstes\u201C anzeigen","catchup.waiting":"ausgestrahlte Folgen warten","catchup.about":"etwa {time}","catchup.none":"Du bist auf dem neuesten Stand","catchup.show_all":"Alle {n} anzeigen","catchup.show_less":"Weniger anzeigen","airing.title":"Diese Woche im Programm","airing.today":"Heute","airing.none":"In den n\xE4chsten 7 Tagen l\xE4uft nichts","airing.show_all":"Alle {n} anzeigen","airing.show_less":"Weniger anzeigen","upcoming.movies":"Kommende Filme","upcoming.games":"Kommende Spiele","upcoming.count":"{n} demn\xE4chst","upcoming.out_today":"Ab heute","upcoming.theatrical":"Im Kino","upcoming.digital":"Digital","upcoming.movies_none":"Keine Filme deiner Merkliste erscheinen im n\xE4chsten Jahr","upcoming.games_none":"Keine geplanten Spiele erscheinen im n\xE4chsten Jahr","badge.premiere":"Premiere","badge.finale":"Finale","badge.mid_finale":"Midseason-Finale","badge.not_aired":"Nicht ausgestrahlt","badge.anime":"Anime","picks.title":"Am h\xE4ufigsten gesehen","picks.actor":"Schauspieler","picks.director":"Regie","picks.writer":"Drehbuch","picks.decade":"Jahrzehnt","picks.genre":"Genre","picks.country":"Land","picks.sub":"{n} Titel \xB7 {time}","picks.sub_one":"{n} Titel \xB7 {time}","picks.based_on":"Basierend auf {n} von {total} Titeln","picks.building":"Wird noch erstellt","picks.progress":"Details werden von TMDB gesammelt \xB7 {n} von {total} Titeln","picks.progress_label":"Von TMDB gesammelte Details","picks.more":"Pl\xE4tze 2 und 3 anzeigen","picks.less":"Pl\xE4tze 2 und 3 ausblenden","picks.waiting":"Details werden von TMDB gesammelt. Das f\xFCllt sich in den n\xE4chsten Aktualisierungen.","picks.none":"Noch nichts anzuzeigen.","wrap.title":"Monatsr\xFCckblick","wrap.older":"\xC4lterer Monat","wrap.newer":"Neuerer Monat","wrap.items":"{n} Folgen und Filme gesehen","wrap.items_one":"1 Folge oder Film gesehen","wrap.tab.overview":"\xDCberblick","wrap.tab.tastes":"Geschmack","wrap.tab.patterns":"Muster","wrap.tab.moments":"Momente","wrap.hours":"Stunden","wrap.episodes":"Folgen","wrap.movies":"Filme","wrap.shows":"Serien","wrap.anime":"Anime","wrap.vs":"{change} gg\xFC. {month}","wrap.estimated":"Stunden aus durchschnittlichen Laufzeiten gesch\xE4tzt","wrap.split":"Was du gesehen hast","wrap.genres":"Top-Genres","wrap.genres_none":"Genres erscheinen, sobald TMDB-Details vorliegen","wrap.discovery":"Entdeckungen","wrap.first_watch":"Erstmals gesehen","wrap.rewatch":"Erneut gesehen","wrap.new":"{n} neu","wrap.revisited":"{n} wiederholt","wrap.items_day":"Eintr\xE4ge / Tag","wrap.hours_day":"Stunden / Tag","wrap.daily":"T\xE4gliche Aktivit\xE4t","wrap.day":"{day}: {n}","wrap.busiest":"Aktivster Tag: {day} \xB7 {n} Eintr\xE4ge","wrap.busiest_one":"Aktivster Tag: {day} \xB7 1 Eintrag","wrap.weekend":"Am Wochenende","wrap.streak":"Beste Streak","wrap.active":"Aktive Tage","wrap.active_value":"{n} von {total}","wrap.most_watched":"Am h\xE4ufigsten gesehen","wrap.games":"Spiele","wrap.play_hours":"Gespielte Stunden","wrap.games_played":"Gespielte Spiele","wrap.binge":"L\xE4ngster Binge","wrap.hours_short":"{n} Std.","wrap.episodes_n":"{n} Folgen","wrap.episodes_n_one":"1 Folge","wrap.movie_once":"Film","wrap.plays":"{n}-mal gesehen","wrap.firsts":"Neu entdeckt","wrap.first_from":"Erster Titel aus {country}","wrap.firsts_none":"Keine neuen L\xE4nder in diesem Monat","wrap.firsts_waiting":"Details werden noch von TMDB gesammelt","wrap.none":"Noch kein abgeschlossener Monat mit Aktivit\xE4t","wrap.so_far":"Bisher","wrap.day_of":"Tag {day} von {total}","wrap.page.overview_partial":"Dein Monat bisher","heatmap.title":"Letzte 12 Monate","heatmap.less":"Weniger","heatmap.more":"Mehr","heatmap.items":"Eintr\xE4ge","heatmap.none":"In den letzten 12 Monaten nichts geschaut","wrap.page.overview":"Dein Monat im R\xFCckblick","wrap.page.tastes":"Dein Geschmack","wrap.page.patterns":"Deine Muster","wrap.page.moments":"Deine Momente","wrap.prev_page":"Vorherige Seite","wrap.next_page":"N\xE4chste Seite","wrap.insight_new":"{pct} % deiner Wiedergaben waren neu","wrap.insight_weekday":"Dein aktivster Wochentag war {weekday}","wrap.insight_top":"{title} war dein meistgesehener Titel","empty.section":"Hier gibt es noch nichts anzuzeigen","unavailable.title":"Refract ist nicht erreichbar","unavailable.text":"Die Karte zeigt deine Daten wieder an, sobald die Integration Refract erreichen kann. Hier musst du nichts tun.","unavailable.check":"Integration pr\xFCfen","waiting.title":"Warten auf Refract","waiting.text":"Das erste Update ist noch nicht angekommen. Das dauert nach dem Start von Home Assistant meist nur ein paar Sekunden.","fun.months":"Das sind etwa {n} Monate Dauerschauen","fun.months_one":"Das ist etwa {n} Monat Dauerschauen","fun.years":"Das sind etwa {n} Jahre Dauerschauen","fun.days":"Das sind etwa {n} Tage Dauerschauen","fun.days_one":"Das ist etwa {n} Tag Dauerschauen","fun.workweeks":"Das sind etwa {n} Vollzeit-Arbeitswochen","fun.lotr":"Genug f\xFCr die erweiterte Herr-der-Ringe-Trilogie etwa {n} Mal","fun.flights":"Genug Zeit, um etwa {n} Mal um die Welt zu fliegen","fun.sleep_nights":"Das sind etwa {n} N\xE4chte Schlaf","fun.sleep_years":"Das sind etwa {n} Jahre Schlaf bei 8 Stunden pro Nacht","fun.sleep_years_one":"Das ist etwa {n} Jahr Schlaf bei 8 Stunden pro Nacht","fun.movies":"Das sind etwa {n} Durchschnittsfilme am St\xFCck","fun.seasons":"Das sind etwa {n} komplette Staffeln mit 22 Folgen","fun.marathons":"Genug Zeit f\xFCr etwa {n} Marathonl\xE4ufe","fun.moon":"Genug f\xFCr etwa {n} einfache Fl\xFCge zum Mond","fun.imdb":"Genug, um die gesamte IMDb Top 250 etwa {n} Mal zu schauen","finish.pace_week":"Etwa {n} Wochen in deinem aktuellen Tempo","finish.pace_week_one":"Etwa 1 Woche in deinem aktuellen Tempo","finish.pace_month":"Etwa {n} Monate in deinem aktuellen Tempo","finish.pace_month_one":"Etwa 1 Monat in deinem aktuellen Tempo","finish.pace_year":"Etwa {n} Jahre in deinem aktuellen Tempo","finish.pace_year_one":"Etwa 1 Jahr in deinem aktuellen Tempo","wrap.view.year":"Jahr","wrap.view.months":"Monate","wrap.year.older":"Fr\xFCheres Jahr","wrap.year.newer":"Sp\xE4teres Jahr","wrap.page.year_overview":"Dein Jahr im R\xFCckblick","wrap.page.year_overview_partial":"Dein Jahr bisher","wrap.page.year_patterns":"Dein Jahr in Monaten","wrap.year.monthly":"Titel pro Monat","wrap.year.busiest_month":"St\xE4rkster Monat: {month} \xB7 {n}","avg.spark":"Folgen und Filme pro Woche in den letzten {n} Wochen","wrap.year.title":"Jahresr\xFCckblick","wrap.year.insight_month":"Dein st\xE4rkster Monat war {month}"};var ua={"card.name":"Estad\xEDsticas de Refract","card.description":"Tiempo de visualizaci\xF3n, biblioteca, racha y qu\xE9 ver a continuaci\xF3n desde tu cuenta de Refract.","empty.no_entity":"Elige una entidad de Refract para empezar.","empty.not_found":"No se encontraron entidades de Refract para {entity}.","empty.nothing_up_next":"Nada a continuaci\xF3n. A\xF1ade una serie o marca un episodio como visto.","hero.total":"Tiempo total de visualizaci\xF3n","hero.titles":"T\xEDtulos","hero.movies":"Pel\xEDculas","hero.tv_shows":"Series","hero.anime":"Anime","hero.games":"Juegos","hero.episodes":"Episodios","unit.month":"meses","unit.month_one":"mes","unit.day":"d\xEDas","unit.day_one":"d\xEDa","unit.hour":"horas","unit.hour_one":"hora","unit.min":"min","unit.h":"h","header.last_watched":"Visto por \xFAltima vez","library.title":"Biblioteca","library.titles":"t\xEDtulos","library.movies":"Pel\xEDculas","library.shows":"Series","library.anime":"Anime","status.completed":"Visto","status.up_to_date":"Al d\xEDa","status.watchlist":"Pendiente","status.in_progress":"Viendo","status.on_hold":"En pausa","status.dropped":"Abandonado","status.other":"Otro","watch.title":"Tiempo dedicado","finish.title":"Por terminar","finish.none":"Nada por terminar","finish.movies":"{n} pel\xEDculas por terminar","finish.movies_one":"1 pel\xEDcula por terminar","finish.shows":"{n} series por terminar","finish.shows_one":"1 serie por terminar","finish.anime":"{n} anime por terminar","finish.anime_one":"1 anime por terminar","streak.title":"Racha","streak.longest":"M\xE1s larga: {n} {unit}","streak.best":"Mejor {n}","streak.still_time":"a\xFAn hay tiempo hoy","streak.none":"Sin racha activa","next.title":"A continuaci\xF3n","next.progress":"{watched} de {aired} episodios emitidos","next.remaining":"{n} restantes","next.mark":"Marcar como visto","next.confirm":"\xBFMarcar como visto?","next.busy":"Marcando\u2026","next.done":"Marcado","next.error":"No se pudo marcar como visto","avg.title":"Promedio semanal","avg.vs_previous":"frente a las 4 semanas anteriores","avg.estimated":"Estimado a partir de tu duraci\xF3n media","avg.items_unit":"a la semana","avg.items_line":"{n} episodios y pel\xEDculas a la semana","avg.items_line_one":"1 episodio o pel\xEDcula a la semana","days7.title":"\xDAltimos 7 d\xEDas","days7.busiest":"D\xEDa m\xE1s activo \xB7 {day}","days7.episodes":"Episodios","days7.movies":"Pel\xEDculas","days7.none":"Nada visto en los \xFAltimos 7 d\xEDas","catchup.title":"Episodios pendientes","catchup.pick":"Mostrar {title} en A continuaci\xF3n","catchup.waiting":"episodios emitidos en espera","catchup.about":"aprox. {time}","catchup.none":"Est\xE1s al d\xEDa","catchup.show_all":"Mostrar los {n}","catchup.show_less":"Mostrar menos","airing.title":"Se emite esta semana","airing.today":"Hoy","airing.none":"Nada se emite en los pr\xF3ximos 7 d\xEDas","airing.show_all":"Mostrar los {n}","airing.show_less":"Mostrar menos","upcoming.movies":"Pr\xF3ximas pel\xEDculas","upcoming.games":"Pr\xF3ximos juegos","upcoming.count":"{n} pr\xF3ximamente","upcoming.out_today":"Sale hoy","upcoming.theatrical":"En cines","upcoming.digital":"Digital","upcoming.movies_none":"Ninguna pel\xEDcula de tu lista se estrena el pr\xF3ximo a\xF1o","upcoming.games_none":"Ning\xFAn juego planeado sale el pr\xF3ximo a\xF1o","badge.premiere":"Estreno","badge.finale":"Final","badge.mid_finale":"Final de media temporada","badge.not_aired":"Sin emitir","badge.anime":"Anime","picks.title":"Lo m\xE1s visto","picks.actor":"Actor","picks.director":"Director","picks.writer":"Guionista","picks.decade":"D\xE9cada","picks.genre":"G\xE9nero","picks.country":"Pa\xEDs","picks.sub":"{n} t\xEDtulos \xB7 {time}","picks.sub_one":"{n} t\xEDtulo \xB7 {time}","picks.based_on":"Basado en {n} de {total} t\xEDtulos","picks.building":"A\xFAn en construcci\xF3n","picks.progress":"Recopilando detalles de TMDB \xB7 {n} de {total} t\xEDtulos","picks.progress_label":"Detalles recopilados de TMDB","picks.more":"Mostrar los puestos 2 y 3","picks.less":"Ocultar los puestos 2 y 3","picks.waiting":"Recopilando detalles de TMDB. Se ir\xE1 completando en las pr\xF3ximas actualizaciones.","picks.none":"A\xFAn no hay nada que mostrar.","wrap.title":"Resumen mensual","wrap.older":"Mes anterior","wrap.newer":"Mes siguiente","wrap.items":"{n} elementos vistos","wrap.items_one":"1 elemento visto","wrap.tab.overview":"Resumen","wrap.tab.tastes":"Gustos","wrap.tab.patterns":"Patrones","wrap.tab.moments":"Momentos","wrap.hours":"Horas","wrap.episodes":"Episodios","wrap.movies":"Pel\xEDculas","wrap.shows":"Series","wrap.anime":"Anime","wrap.vs":"{change} frente a {month}","wrap.estimated":"Horas estimadas a partir de duraciones medias","wrap.split":"Lo que has visto","wrap.genres":"G\xE9neros principales","wrap.genres_none":"Los g\xE9neros aparecen cuando hay detalles de TMDB","wrap.discovery":"Descubrimiento","wrap.first_watch":"Primera vez","wrap.rewatch":"Repetici\xF3n","wrap.new":"{n} nuevos","wrap.revisited":"{n} repetidos","wrap.items_day":"Elementos / d\xEDa","wrap.hours_day":"Horas / d\xEDa","wrap.daily":"Actividad diaria","wrap.day":"{day}: {n}","wrap.busiest":"D\xEDa m\xE1s activo: {day} \xB7 {n} elementos","wrap.busiest_one":"D\xEDa m\xE1s activo: {day} \xB7 1 elemento","wrap.weekend":"En fin de semana","wrap.streak":"Mejor racha","wrap.active":"D\xEDas activos","wrap.active_value":"{n} de {total}","wrap.most_watched":"Lo m\xE1s visto","wrap.games":"Juegos","wrap.play_hours":"Horas jugadas","wrap.games_played":"Juegos jugados","wrap.binge":"Marat\xF3n m\xE1s largo","wrap.hours_short":"{n} h","wrap.episodes_n":"{n} episodios","wrap.episodes_n_one":"1 episodio","wrap.movie_once":"Pel\xEDcula","wrap.plays":"{n} reproducciones","wrap.firsts":"Novedades","wrap.first_from":"Primer t\xEDtulo de {country}","wrap.firsts_none":"Ning\xFAn pa\xEDs nuevo este mes","wrap.firsts_waiting":"A\xFAn se est\xE1n recopilando detalles de TMDB","wrap.none":"Todav\xEDa no hay ning\xFAn mes completo con visualizaciones","wrap.so_far":"Hasta ahora","wrap.day_of":"D\xEDa {day} de {total}","wrap.page.overview_partial":"Tu mes hasta ahora","heatmap.title":"\xDAltimos 12 meses","heatmap.less":"Menos","heatmap.more":"M\xE1s","heatmap.items":"Elementos","heatmap.none":"Nada visto en los \xFAltimos 12 meses","wrap.page.overview":"Tu mes, resumido","wrap.page.tastes":"Tus gustos","wrap.page.patterns":"Tus patrones","wrap.page.moments":"Tus momentos","wrap.prev_page":"P\xE1gina anterior","wrap.next_page":"P\xE1gina siguiente","wrap.insight_new":"El {pct}% de lo que viste era nuevo para ti","wrap.insight_weekday":"Tu d\xEDa de la semana m\xE1s activo fue {weekday}","wrap.insight_top":"{title} fue tu t\xEDtulo m\xE1s visto","empty.section":"A\xFAn no hay nada que mostrar aqu\xED","unavailable.title":"No se puede acceder a Refract","unavailable.text":"La tarjeta volver\xE1 a mostrar tus datos en cuanto la integraci\xF3n pueda acceder a Refract. No hay nada que hacer aqu\xED.","unavailable.check":"Revisar la integraci\xF3n","waiting.title":"Esperando a Refract","waiting.text":"La primera actualizaci\xF3n a\xFAn no ha llegado. Suele tardar unos segundos despu\xE9s de iniciar Home Assistant.","fun.months":"Son unos {n} meses de visualizaci\xF3n continua","fun.months_one":"Es aproximadamente {n} mes de visualizaci\xF3n continua","fun.years":"Son unos {n} a\xF1os de visualizaci\xF3n continua","fun.days":"Son unos {n} d\xEDas de visualizaci\xF3n continua","fun.days_one":"Es aproximadamente {n} d\xEDa de visualizaci\xF3n continua","fun.workweeks":"Son unas {n} semanas laborales a jornada completa","fun.lotr":"Suficiente para ver la trilog\xEDa extendida de El Se\xF1or de los Anillos unas {n} veces","fun.flights":"Tiempo suficiente para dar la vuelta al mundo en avi\xF3n unas {n} veces","fun.sleep_nights":"Son unas {n} noches de sue\xF1o","fun.sleep_years":"Son unos {n} a\xF1os de sue\xF1o a raz\xF3n de 8 horas por noche","fun.sleep_years_one":"Es aproximadamente {n} a\xF1o de sue\xF1o a raz\xF3n de 8 horas por noche","fun.movies":"Son unas {n} pel\xEDculas de duraci\xF3n media seguidas","fun.seasons":"Son unas {n} temporadas completas de 22 episodios","fun.marathons":"Tiempo suficiente para correr unos {n} maratones","fun.moon":"Suficiente para unos {n} viajes de ida a la Luna","fun.imdb":"Suficiente para ver todo el Top 250 de IMDb unas {n} veces","finish.pace_week":"Unas {n} semanas a tu ritmo actual","finish.pace_week_one":"Una semana a tu ritmo actual","finish.pace_month":"Unos {n} meses a tu ritmo actual","finish.pace_month_one":"Un mes a tu ritmo actual","finish.pace_year":"Unos {n} a\xF1os a tu ritmo actual","finish.pace_year_one":"Un a\xF1o a tu ritmo actual","wrap.view.year":"A\xF1o","wrap.view.months":"Meses","wrap.year.older":"A\xF1o anterior","wrap.year.newer":"A\xF1o siguiente","wrap.page.year_overview":"Tu a\xF1o, resumido","wrap.page.year_overview_partial":"Tu a\xF1o hasta ahora","wrap.page.year_patterns":"Tu a\xF1o por meses","wrap.year.monthly":"T\xEDtulos por mes","wrap.year.busiest_month":"Mes m\xE1s activo: {month} \xB7 {n}","avg.spark":"Episodios y pel\xEDculas por semana en las \xFAltimas {n} semanas","wrap.year.title":"Resumen del a\xF1o","wrap.year.insight_month":"Tu mes m\xE1s activo fue {month}"};var ma={"card.name":"Statistiques Refract","card.description":"Temps de visionnage, biblioth\xE8que, s\xE9rie de jours et prochains \xE9pisodes de votre compte Refract.","empty.no_entity":"Choisissez une entit\xE9 Refract pour commencer.","empty.not_found":"Aucune entit\xE9 Refract trouv\xE9e pour {entity}.","empty.nothing_up_next":"Rien \xE0 voir ensuite. Ajoutez une s\xE9rie ou marquez un \xE9pisode comme vu.","hero.total":"Temps de visionnage total","hero.titles":"Titres","hero.movies":"Films","hero.tv_shows":"S\xE9ries","hero.anime":"Anim\xE9s","hero.games":"Jeux","hero.episodes":"\xC9pisodes","unit.month":"mois","unit.month_one":"mois","unit.day":"jours","unit.day_one":"jour","unit.hour":"heures","unit.hour_one":"heure","unit.min":"min","unit.h":"h","header.last_watched":"Dernier visionnage","library.title":"Biblioth\xE8que","library.titles":"titres","library.movies":"Films","library.shows":"S\xE9ries","library.anime":"Anim\xE9s","status.completed":"Vu","status.up_to_date":"\xC0 jour","status.watchlist":"\xC0 voir","status.in_progress":"En cours","status.on_hold":"En pause","status.dropped":"Abandonn\xE9","status.other":"Autre","watch.title":"Temps pass\xE9","finish.title":"Reste \xE0 voir","finish.none":"Il ne reste rien \xE0 voir","finish.movies":"{n} films \xE0 terminer","finish.movies_one":"1 film \xE0 terminer","finish.shows":"{n} s\xE9ries \xE0 terminer","finish.shows_one":"1 s\xE9rie \xE0 terminer","finish.anime":"{n} anim\xE9s \xE0 terminer","finish.anime_one":"1 anim\xE9 \xE0 terminer","streak.title":"Jours cons\xE9cutifs","streak.longest":"Record : {n} {unit}","streak.best":"Meilleur : {n}","streak.still_time":"il reste du temps aujourd'hui","streak.none":"Aucune s\xE9rie de jours en cours","next.title":"\xC0 suivre","next.progress":"{watched} sur {aired} \xE9pisodes diffus\xE9s","next.remaining":"{n} restants","next.mark":"Marquer comme vu","next.confirm":"Marquer comme vu ?","next.busy":"Marquage\u2026","next.done":"Marqu\xE9","next.error":"Impossible de marquer comme vu","avg.title":"Moyenne par semaine","avg.vs_previous":"par rapport aux 4 semaines pr\xE9c\xE9dentes","avg.estimated":"Estim\xE9 \xE0 partir de votre dur\xE9e moyenne","avg.items_unit":"par semaine","avg.items_line":"{n} \xE9pisodes et films par semaine","avg.items_line_one":"1 \xE9pisode ou film par semaine","days7.title":"7 derniers jours","days7.busiest":"Jour le plus actif \xB7 {day}","days7.episodes":"\xC9pisodes","days7.movies":"Films","days7.none":"Rien regard\xE9 ces 7 derniers jours","catchup.title":"Retard \xE0 rattraper","catchup.pick":"Afficher {title} dans \xC0 suivre","catchup.waiting":"\xE9pisodes diffus\xE9s en attente","catchup.about":"environ {time}","catchup.none":"Vous \xEAtes \xE0 jour","catchup.show_all":"Tout afficher ({n})","catchup.show_less":"Afficher moins","airing.title":"Diffusions de la semaine","airing.today":"Aujourd'hui","airing.none":"Aucune diffusion dans les 7 prochains jours","airing.show_all":"Tout afficher ({n})","airing.show_less":"Afficher moins","upcoming.movies":"Films \xE0 venir","upcoming.games":"Jeux \xE0 venir","upcoming.count":"{n} \xE0 venir","upcoming.out_today":"Sort aujourd'hui","upcoming.theatrical":"Au cin\xE9ma","upcoming.digital":"Num\xE9rique","upcoming.movies_none":"Aucun film de votre liste ne sort dans l'ann\xE9e","upcoming.games_none":"Aucun jeu pr\xE9vu ne sort dans l'ann\xE9e","badge.premiere":"Premi\xE8re","badge.finale":"Finale","badge.mid_finale":"Finale de mi-saison","badge.not_aired":"Non diffus\xE9","badge.anime":"Anim\xE9","picks.title":"Les plus regard\xE9s","picks.actor":"Acteur","picks.director":"R\xE9alisateur","picks.writer":"Sc\xE9nariste","picks.decade":"D\xE9cennie","picks.genre":"Genre","picks.country":"Pays","picks.sub":"{n} titres \xB7 {time}","picks.sub_one":"{n} titre \xB7 {time}","picks.based_on":"Bas\xE9 sur {n} titres sur {total}","picks.building":"En cours de cr\xE9ation","picks.progress":"R\xE9cup\xE9ration des d\xE9tails depuis TMDB \xB7 {n} titres sur {total}","picks.progress_label":"D\xE9tails r\xE9cup\xE9r\xE9s depuis TMDB","picks.more":"Afficher les places 2 et 3","picks.less":"Masquer les places 2 et 3","picks.waiting":"R\xE9cup\xE9ration des d\xE9tails depuis TMDB. Cela se compl\xE8te au fil des prochaines mises \xE0 jour.","picks.none":"Rien \xE0 afficher pour le moment.","wrap.title":"Bilan du mois","wrap.older":"Mois pr\xE9c\xE9dent","wrap.newer":"Mois suivant","wrap.items":"{n} \xE9l\xE9ments regard\xE9s","wrap.items_one":"1 \xE9l\xE9ment regard\xE9","wrap.tab.overview":"Aper\xE7u","wrap.tab.tastes":"Go\xFBts","wrap.tab.patterns":"Habitudes","wrap.tab.moments":"Moments","wrap.hours":"Heures","wrap.episodes":"\xC9pisodes","wrap.movies":"Films","wrap.shows":"S\xE9ries","wrap.anime":"Anim\xE9s","wrap.vs":"{change} par rapport \xE0 {month}","wrap.estimated":"Heures estim\xE9es d'apr\xE8s les dur\xE9es moyennes","wrap.split":"Ce que vous avez regard\xE9","wrap.genres":"Genres pr\xE9f\xE9r\xE9s","wrap.genres_none":"Les genres apparaissent d\xE8s que les d\xE9tails TMDB sont disponibles","wrap.discovery":"D\xE9couvertes","wrap.first_watch":"Premi\xE8re vision","wrap.rewatch":"Revisionnage","wrap.new":"{n} nouveaux","wrap.revisited":"{n} revus","wrap.items_day":"\xC9l\xE9ments / jour","wrap.hours_day":"Heures / jour","wrap.daily":"Activit\xE9 quotidienne","wrap.day":"{day} : {n}","wrap.busiest":"Jour le plus actif : {day} \xB7 {n} \xE9l\xE9ments","wrap.busiest_one":"Jour le plus actif : {day} \xB7 1 \xE9l\xE9ment","wrap.weekend":"Le week-end","wrap.streak":"Meilleure s\xE9rie","wrap.active":"Jours actifs","wrap.active_value":"{n} sur {total}","wrap.most_watched":"Les plus regard\xE9s","wrap.games":"Jeux","wrap.play_hours":"Heures de jeu","wrap.games_played":"Jeux jou\xE9s","wrap.binge":"Plus long marathon","wrap.hours_short":"{n} h","wrap.episodes_n":"{n} \xE9pisodes","wrap.episodes_n_one":"1 \xE9pisode","wrap.movie_once":"Film","wrap.plays":"{n} visionnages","wrap.firsts":"Nouveaut\xE9s","wrap.first_from":"Premier titre : {country}","wrap.firsts_none":"Aucun nouveau pays ce mois-ci","wrap.firsts_waiting":"R\xE9cup\xE9ration des d\xE9tails TMDB en cours","wrap.none":"Aucun mois termin\xE9 avec des visionnages pour l'instant","wrap.so_far":"Jusqu'ici","wrap.day_of":"Jour {day} sur {total}","wrap.page.overview_partial":"Votre mois jusqu'ici","heatmap.title":"12 derniers mois","heatmap.less":"Moins","heatmap.more":"Plus","heatmap.items":"\xC9l\xE9ments","heatmap.none":"Rien regard\xE9 ces 12 derniers mois","wrap.page.overview":"Votre mois en r\xE9sum\xE9","wrap.page.tastes":"Vos go\xFBts","wrap.page.patterns":"Vos habitudes","wrap.page.moments":"Vos moments","wrap.prev_page":"Page pr\xE9c\xE9dente","wrap.next_page":"Page suivante","wrap.insight_new":"{pct} % de vos visionnages \xE9taient in\xE9dits","wrap.insight_weekday":"Votre jour de la semaine le plus actif : {weekday}","wrap.insight_top":"{title} est votre titre le plus regard\xE9","empty.section":"Rien \xE0 afficher pour le moment","unavailable.title":"Refract est injoignable","unavailable.text":"La carte affiche de nouveau vos donn\xE9es d\xE8s que l'int\xE9gration peut joindre Refract. Il n'y a rien \xE0 faire ici.","unavailable.check":"V\xE9rifier l'int\xE9gration","waiting.title":"En attente de Refract","waiting.text":"La premi\xE8re mise \xE0 jour n'est pas encore arriv\xE9e. Cela prend en g\xE9n\xE9ral quelques secondes apr\xE8s le d\xE9marrage de Home Assistant.","fun.months":"Soit environ {n} mois de visionnage non-stop","fun.months_one":"Soit environ {n} mois de visionnage non-stop","fun.years":"Soit environ {n} ans de visionnage non-stop","fun.days":"Soit environ {n} jours de visionnage non-stop","fun.days_one":"Soit environ {n} jour de visionnage non-stop","fun.workweeks":"Soit environ {n} semaines de travail \xE0 temps plein","fun.lotr":"De quoi regarder la trilogie \xE9tendue du Seigneur des anneaux environ {n} fois","fun.flights":"Assez de temps pour faire environ {n} fois le tour du monde en avion","fun.sleep_nights":"Soit environ {n} nuits de sommeil","fun.sleep_years":"Soit environ {n} ans de sommeil \xE0 raison de 8 heures par nuit","fun.sleep_years_one":"Soit environ {n} an de sommeil \xE0 raison de 8 heures par nuit","fun.movies":"Soit environ {n} films de dur\xE9e moyenne \xE0 la suite","fun.seasons":"Soit environ {n} saisons compl\xE8tes de 22 \xE9pisodes","fun.marathons":"Assez de temps pour courir environ {n} marathons","fun.moon":"De quoi faire environ {n} allers simples vers la Lune","fun.imdb":"De quoi regarder tout le Top 250 d'IMDb environ {n} fois","finish.pace_week":"Environ {n} semaines \xE0 ton rythme actuel","finish.pace_week_one":"Environ 1 semaine \xE0 ton rythme actuel","finish.pace_month":"Environ {n} mois \xE0 ton rythme actuel","finish.pace_month_one":"Environ 1 mois \xE0 ton rythme actuel","finish.pace_year":"Environ {n} ans \xE0 ton rythme actuel","finish.pace_year_one":"Environ 1 an \xE0 ton rythme actuel","wrap.view.year":"Ann\xE9e","wrap.view.months":"Mois","wrap.year.older":"Ann\xE9e pr\xE9c\xE9dente","wrap.year.newer":"Ann\xE9e suivante","wrap.page.year_overview":"Ton ann\xE9e en r\xE9sum\xE9","wrap.page.year_overview_partial":"Ton ann\xE9e jusqu'ici","wrap.page.year_patterns":"Ton ann\xE9e en mois","wrap.year.monthly":"Titres par mois","wrap.year.busiest_month":"Mois le plus actif : {month} \xB7 {n}","avg.spark":"\xC9pisodes et films par semaine sur les {n} derni\xE8res semaines","wrap.year.title":"Bilan annuel","wrap.year.insight_month":"Ton mois le plus actif \xE9tait {month}"};var ha={"card.name":"Statistiche Refract","card.description":"Tempo di visione, libreria, serie di giorni e cosa guardare dopo dal tuo account Refract.","empty.no_entity":"Scegli un'entit\xE0 Refract per iniziare.","empty.not_found":"Nessuna entit\xE0 Refract trovata per {entity}.","empty.nothing_up_next":"Niente in arrivo. Aggiungi una serie o segna un episodio come visto.","hero.total":"Tempo di visione totale","hero.titles":"Titoli","hero.movies":"Film","hero.tv_shows":"Serie TV","hero.anime":"Anime","hero.games":"Giochi","hero.episodes":"Episodi","unit.month":"mesi","unit.month_one":"mese","unit.day":"giorni","unit.day_one":"giorno","unit.hour":"ore","unit.hour_one":"ora","unit.min":"min","unit.h":"h","header.last_watched":"Ultima visione","library.title":"Libreria","library.titles":"titoli","library.movies":"Film","library.shows":"Serie TV","library.anime":"Anime","status.completed":"Visto","status.up_to_date":"Aggiornato","status.watchlist":"Da vedere","status.in_progress":"In corso","status.on_hold":"In pausa","status.dropped":"Abbandonato","status.other":"Altro","watch.title":"Tempo dedicato","finish.title":"Ancora da finire","finish.none":"Niente da finire","finish.movies":"{n} film da finire","finish.movies_one":"1 film da finire","finish.shows":"{n} serie TV da finire","finish.shows_one":"1 serie TV da finire","finish.anime":"{n} anime da finire","finish.anime_one":"1 anime da finire","streak.title":"Serie di giorni","streak.longest":"Pi\xF9 lunga: {n} {unit}","streak.best":"Record {n}","streak.still_time":"c'\xE8 ancora tempo oggi","streak.none":"Nessuna serie attiva","next.title":"Prossimo da guardare","next.progress":"{watched} di {aired} episodi andati in onda","next.remaining":"{n} rimanenti","next.mark":"Segna come visto","next.confirm":"Segnare come visto?","next.busy":"Salvataggio\u2026","next.done":"Segnato","next.error":"Impossibile segnare come visto","avg.title":"Media settimanale","avg.vs_previous":"rispetto alle 4 settimane precedenti","avg.estimated":"Stimato dalla tua durata media","avg.items_unit":"a settimana","avg.items_line":"{n} episodi e film a settimana","avg.items_line_one":"1 episodio o film a settimana","days7.title":"Ultimi 7 giorni","days7.busiest":"Giorno pi\xF9 attivo \xB7 {day}","days7.episodes":"Episodi","days7.movies":"Film","days7.none":"Niente guardato negli ultimi 7 giorni","catchup.title":"Arretrati da recuperare","catchup.pick":"Mostra {title} in Prossimo da guardare","catchup.waiting":"episodi andati in onda in attesa","catchup.about":"circa {time}","catchup.none":"Sei in pari","catchup.show_all":"Mostra tutti ({n})","catchup.show_less":"Mostra meno","airing.title":"In onda questa settimana","airing.today":"Oggi","airing.none":"Niente in onda nei prossimi 7 giorni","airing.show_all":"Mostra tutti ({n})","airing.show_less":"Mostra meno","upcoming.movies":"Film in uscita","upcoming.games":"Giochi in uscita","upcoming.count":"{n} in arrivo","upcoming.out_today":"Esce oggi","upcoming.theatrical":"Al cinema","upcoming.digital":"Digitale","upcoming.movies_none":"Nessun film della tua lista esce nel prossimo anno","upcoming.games_none":"Nessun gioco in programma esce nel prossimo anno","badge.premiere":"Premi\xE8re","badge.finale":"Finale","badge.mid_finale":"Finale di met\xE0 stagione","badge.not_aired":"Non ancora in onda","badge.anime":"Anime","picks.title":"Pi\xF9 guardati","picks.actor":"Attore","picks.director":"Regista","picks.writer":"Sceneggiatore","picks.decade":"Decennio","picks.genre":"Genere","picks.country":"Paese","picks.sub":"{n} titoli \xB7 {time}","picks.sub_one":"{n} titolo \xB7 {time}","picks.based_on":"Basato su {n} di {total} titoli","picks.building":"Ancora in costruzione","picks.progress":"Raccolta dei dettagli da TMDB \xB7 {n} di {total} titoli","picks.progress_label":"Dettagli raccolti da TMDB","picks.more":"Mostra i posti 2 e 3","picks.less":"Nascondi i posti 2 e 3","picks.waiting":"Raccolta dei dettagli da TMDB in corso. Si completer\xE0 nei prossimi aggiornamenti.","picks.none":"Ancora niente da mostrare.","wrap.title":"Riepilogo mensile","wrap.older":"Mese precedente","wrap.newer":"Mese successivo","wrap.items":"{n} elementi guardati","wrap.items_one":"1 elemento guardato","wrap.tab.overview":"Panoramica","wrap.tab.tastes":"Gusti","wrap.tab.patterns":"Abitudini","wrap.tab.moments":"Momenti","wrap.hours":"Ore","wrap.episodes":"Episodi","wrap.movies":"Film","wrap.shows":"Serie TV","wrap.anime":"Anime","wrap.vs":"{change} rispetto a {month}","wrap.estimated":"Ore stimate dalle durate medie","wrap.split":"Cosa hai guardato","wrap.genres":"Generi principali","wrap.genres_none":"I generi compaiono quando i dettagli TMDB sono disponibili","wrap.discovery":"Scoperte","wrap.first_watch":"Prima visione","wrap.rewatch":"Rivisione","wrap.new":"{n} nuovi","wrap.revisited":"{n} rivisti","wrap.items_day":"Elementi / giorno","wrap.hours_day":"Ore / giorno","wrap.daily":"Attivit\xE0 giornaliera","wrap.day":"{day}: {n}","wrap.busiest":"Giorno pi\xF9 attivo: {day} \xB7 {n} elementi","wrap.busiest_one":"Giorno pi\xF9 attivo: {day} \xB7 1 elemento","wrap.weekend":"Nel weekend","wrap.streak":"Serie migliore","wrap.active":"Giorni attivi","wrap.active_value":"{n} su {total}","wrap.most_watched":"Pi\xF9 guardati","wrap.games":"Giochi","wrap.play_hours":"Ore di gioco","wrap.games_played":"Giochi giocati","wrap.binge":"Maratona pi\xF9 lunga","wrap.hours_short":"{n} h","wrap.episodes_n":"{n} episodi","wrap.episodes_n_one":"1 episodio","wrap.movie_once":"Film","wrap.plays":"{n} visioni","wrap.firsts":"Novit\xE0","wrap.first_from":"Primo titolo da {country}","wrap.firsts_none":"Nessun nuovo paese questo mese","wrap.firsts_waiting":"Raccolta dei dettagli TMDB ancora in corso","wrap.none":"Ancora nessun mese completo con visioni","wrap.so_far":"Finora","wrap.day_of":"Giorno {day} di {total}","wrap.page.overview_partial":"Il tuo mese finora","heatmap.title":"Ultimi 12 mesi","heatmap.less":"Meno","heatmap.more":"Pi\xF9","heatmap.items":"Elementi","heatmap.none":"Niente guardato negli ultimi 12 mesi","wrap.page.overview":"Il tuo mese in sintesi","wrap.page.tastes":"I tuoi gusti","wrap.page.patterns":"Le tue abitudini","wrap.page.moments":"I tuoi momenti","wrap.prev_page":"Pagina precedente","wrap.next_page":"Pagina successiva","wrap.insight_new":"Il {pct}% delle tue visioni era nuovo","wrap.insight_weekday":"Il tuo giorno della settimana pi\xF9 attivo \xE8 stato {weekday}","wrap.insight_top":"{title} \xE8 stato il titolo pi\xF9 guardato","empty.section":"Ancora niente da mostrare qui","unavailable.title":"Refract non \xE8 raggiungibile","unavailable.text":"La scheda mostrer\xE0 di nuovo i tuoi dati non appena l'integrazione potr\xE0 raggiungere Refract. Qui non c'\xE8 nulla da fare.","unavailable.check":"Controlla l'integrazione","waiting.title":"In attesa di Refract","waiting.text":"Il primo aggiornamento non \xE8 ancora arrivato. Di solito servono pochi secondi dopo l'avvio di Home Assistant.","fun.months":"Sono circa {n} mesi di visione ininterrotta","fun.months_one":"\xC8 circa {n} mese di visione ininterrotta","fun.years":"Sono circa {n} anni di visione ininterrotta","fun.days":"Sono circa {n} giorni di visione ininterrotta","fun.days_one":"\xC8 circa {n} giorno di visione ininterrotta","fun.workweeks":"Sono circa {n} settimane lavorative a tempo pieno","fun.lotr":"Abbastanza per la trilogia estesa del Signore degli Anelli circa {n} volte","fun.flights":"Tempo sufficiente per fare il giro del mondo in aereo circa {n} volte","fun.sleep_nights":"Sono circa {n} notti di sonno","fun.sleep_years":"Sono circa {n} anni di sonno a 8 ore per notte","fun.sleep_years_one":"\xC8 circa {n} anno di sonno a 8 ore per notte","fun.movies":"Sono circa {n} film di durata media di fila","fun.seasons":"Sono circa {n} stagioni complete da 22 episodi","fun.marathons":"Tempo sufficiente per correre circa {n} maratone","fun.moon":"Abbastanza per circa {n} viaggi di sola andata sulla Luna","fun.imdb":"Abbastanza per guardare l'intera Top 250 di IMDb circa {n} volte","finish.pace_week":"Circa {n} settimane al tuo ritmo attuale","finish.pace_week_one":"Circa 1 settimana al tuo ritmo attuale","finish.pace_month":"Circa {n} mesi al tuo ritmo attuale","finish.pace_month_one":"Circa 1 mese al tuo ritmo attuale","finish.pace_year":"Circa {n} anni al tuo ritmo attuale","finish.pace_year_one":"Circa 1 anno al tuo ritmo attuale","wrap.view.year":"Anno","wrap.view.months":"Mesi","wrap.year.older":"Anno precedente","wrap.year.newer":"Anno successivo","wrap.page.year_overview":"Il tuo anno in sintesi","wrap.page.year_overview_partial":"Il tuo anno finora","wrap.page.year_patterns":"Il tuo anno per mesi","wrap.year.monthly":"Titoli al mese","wrap.year.busiest_month":"Mese pi\xF9 attivo: {month} \xB7 {n}","avg.spark":"Episodi e film a settimana nelle ultime {n} settimane","wrap.year.title":"Riepilogo annuale","wrap.year.insight_month":"Il tuo mese pi\xF9 attivo \xE8 stato {month}"};var ga={"card.name":"Refract-statistieken","card.description":"Kijktijd, bibliotheek, streak en wat je hierna kunt kijken uit je Refract-account.","empty.no_entity":"Kies een Refract-entiteit om te beginnen.","empty.not_found":"Geen Refract-entiteiten gevonden voor {entity}.","empty.nothing_up_next":"Niets op de planning. Voeg een serie toe of markeer een aflevering als gezien.","hero.total":"Totale kijktijd","hero.titles":"Titels","hero.movies":"Films","hero.tv_shows":"Series","hero.anime":"Anime","hero.games":"Games","hero.episodes":"Afleveringen","unit.month":"maanden","unit.month_one":"maand","unit.day":"dagen","unit.day_one":"dag","unit.hour":"uur","unit.hour_one":"uur","unit.min":"min","unit.h":"u","header.last_watched":"Laatst bekeken","library.title":"Bibliotheek","library.titles":"titels","library.movies":"Films","library.shows":"Series","library.anime":"Anime","status.completed":"Bekeken","status.up_to_date":"Bij","status.watchlist":"Plan om te kijken","status.in_progress":"Bezig","status.on_hold":"On hold","status.dropped":"Gestopt","status.other":"Overig","watch.title":"Bestede tijd","finish.title":"Nog af te kijken","finish.none":"Niets meer af te kijken","finish.movies":"{n} films af te kijken","finish.movies_one":"1 film af te kijken","finish.shows":"{n} series af te kijken","finish.shows_one":"1 serie af te kijken","finish.anime":"{n} anime af te kijken","finish.anime_one":"1 anime af te kijken","streak.title":"Streak","streak.longest":"Langste: {n} {unit}","streak.best":"Beste {n}","streak.still_time":"vandaag nog tijd","streak.none":"Geen actieve streak","next.title":"Hierna","next.progress":"{watched} van {aired} uitgezonden afleveringen","next.remaining":"{n} te gaan","next.mark":"Markeer als gezien","next.confirm":"Markeren als gezien?","next.busy":"Markeren\u2026","next.done":"Gemarkeerd","next.error":"Markeren als gezien mislukt","avg.title":"Gemiddeld per week","avg.vs_previous":"t.o.v. de vorige 4 weken","avg.estimated":"Geschat op basis van je gemiddelde speelduur","avg.items_unit":"per week","avg.items_line":"{n} afleveringen en films per week","avg.items_line_one":"1 aflevering of film per week","days7.title":"Afgelopen 7 dagen","days7.busiest":"Drukste dag \xB7 {day}","days7.episodes":"Afleveringen","days7.movies":"Films","days7.none":"Niets bekeken in de afgelopen 7 dagen","catchup.title":"Achterstand","catchup.pick":"Toon {title} bij Hierna","catchup.waiting":"uitgezonden afleveringen wachten","catchup.about":"ongeveer {time}","catchup.none":"Je bent helemaal bij","catchup.show_all":"Toon alle {n}","catchup.show_less":"Toon minder","airing.title":"Deze week te zien","airing.today":"Vandaag","airing.none":"Niets te zien in de komende 7 dagen","airing.show_all":"Toon alle {n}","airing.show_less":"Toon minder","upcoming.movies":"Aankomende films","upcoming.games":"Aankomende games","upcoming.count":"{n} binnenkort","upcoming.out_today":"Vandaag uit","upcoming.theatrical":"In de bioscoop","upcoming.digital":"Digitaal","upcoming.movies_none":"Geen films van je kijklijst komen het komende jaar uit","upcoming.games_none":"Geen geplande games komen het komende jaar uit","badge.premiere":"Premi\xE8re","badge.finale":"Finale","badge.mid_finale":"Finale van het halve seizoen","badge.not_aired":"Niet uitgezonden","badge.anime":"Anime","picks.title":"Meest bekeken","picks.actor":"Acteur","picks.director":"Regisseur","picks.writer":"Schrijver","picks.decade":"Decennium","picks.genre":"Genre","picks.country":"Land","picks.sub":"{n} titels \xB7 {time}","picks.sub_one":"{n} titel \xB7 {time}","picks.based_on":"Gebaseerd op {n} van {total} titels","picks.building":"Wordt nog opgebouwd","picks.progress":"Details ophalen bij TMDB \xB7 {n} van {total} titels","picks.progress_label":"Details opgehaald bij TMDB","picks.more":"Toon plaats 2 en 3","picks.less":"Verberg plaats 2 en 3","picks.waiting":"Details worden opgehaald bij TMDB. Dit vult zich bij de komende updates.","picks.none":"Nog niets om te tonen.","wrap.title":"Maandoverzicht","wrap.older":"Oudere maand","wrap.newer":"Nieuwere maand","wrap.items":"{n} items bekeken","wrap.items_one":"1 item bekeken","wrap.tab.overview":"Overzicht","wrap.tab.tastes":"Smaak","wrap.tab.patterns":"Patronen","wrap.tab.moments":"Momenten","wrap.hours":"Uren","wrap.episodes":"Afleveringen","wrap.movies":"Films","wrap.shows":"Series","wrap.anime":"Anime","wrap.vs":"{change} t.o.v. {month}","wrap.estimated":"Uren geschat op basis van gemiddelde speelduur","wrap.split":"Wat je keek","wrap.genres":"Topgenres","wrap.genres_none":"Genres verschijnen zodra TMDB-details beschikbaar zijn","wrap.discovery":"Ontdekkingen","wrap.first_watch":"Eerste keer","wrap.rewatch":"Opnieuw gekeken","wrap.new":"{n} nieuw","wrap.revisited":"{n} herzien","wrap.items_day":"Items / dag","wrap.hours_day":"Uren / dag","wrap.daily":"Dagelijkse activiteit","wrap.day":"{day}: {n}","wrap.busiest":"Drukste dag: {day} \xB7 {n} items","wrap.busiest_one":"Drukste dag: {day} \xB7 1 item","wrap.weekend":"In het weekend","wrap.streak":"Beste streak","wrap.active":"Actieve dagen","wrap.active_value":"{n} van {total}","wrap.most_watched":"Meest bekeken","wrap.games":"Games","wrap.play_hours":"Gespeelde uren","wrap.games_played":"Gespeelde games","wrap.binge":"Langste binge","wrap.hours_short":"{n} u","wrap.episodes_n":"{n} afleveringen","wrap.episodes_n_one":"1 aflevering","wrap.movie_once":"Film","wrap.plays":"{n} keer bekeken","wrap.firsts":"Primeurs","wrap.first_from":"Eerste titel uit {country}","wrap.firsts_none":"Geen nieuwe landen deze maand","wrap.firsts_waiting":"TMDB-details worden nog opgehaald","wrap.none":"Nog geen afgeronde maand met kijkactiviteit","wrap.so_far":"Tot nu toe","wrap.day_of":"Dag {day} van {total}","wrap.page.overview_partial":"Jouw maand tot nu toe","heatmap.title":"Laatste 12 maanden","heatmap.less":"Minder","heatmap.more":"Meer","heatmap.items":"Items","heatmap.none":"Niets bekeken in de laatste 12 maanden","wrap.page.overview":"Jouw maand, samengevat","wrap.page.tastes":"Jouw smaak","wrap.page.patterns":"Jouw patronen","wrap.page.moments":"Jouw momenten","wrap.prev_page":"Vorige pagina","wrap.next_page":"Volgende pagina","wrap.insight_new":"{pct}% van wat je keek was nieuw","wrap.insight_weekday":"Je drukste dag van de week was {weekday}","wrap.insight_top":"{title} was je meest bekeken titel","empty.section":"Hier valt nog niets te tonen","unavailable.title":"Refract is niet bereikbaar","unavailable.text":"De kaart toont je gegevens weer zodra de integratie Refract kan bereiken. Hier hoef je niets te doen.","unavailable.check":"Integratie controleren","waiting.title":"Wachten op Refract","waiting.text":"De eerste update is nog niet binnen. Dat duurt na het starten van Home Assistant meestal een paar seconden.","fun.months":"Dat is ongeveer {n} maanden non-stop kijken","fun.months_one":"Dat is ongeveer {n} maand non-stop kijken","fun.years":"Dat is ongeveer {n} jaar non-stop kijken","fun.days":"Dat is ongeveer {n} dagen non-stop kijken","fun.days_one":"Dat is ongeveer {n} dag non-stop kijken","fun.workweeks":"Dat zijn ongeveer {n} fulltime werkweken","fun.lotr":"Genoeg voor de uitgebreide Lord of the Rings-trilogie ongeveer {n} keer","fun.flights":"Genoeg tijd om ongeveer {n} keer de wereld rond te vliegen","fun.sleep_nights":"Dat zijn ongeveer {n} nachten slaap","fun.sleep_years":"Dat is ongeveer {n} jaar slaap bij 8 uur per nacht","fun.sleep_years_one":"Dat is ongeveer {n} jaar slaap bij 8 uur per nacht","fun.movies":"Dat zijn ongeveer {n} gemiddelde films achter elkaar","fun.seasons":"Dat zijn ongeveer {n} complete seizoenen van 22 afleveringen","fun.marathons":"Genoeg tijd om ongeveer {n} marathons te lopen","fun.moon":"Genoeg voor ongeveer {n} enkele reizen naar de maan","fun.imdb":"Genoeg om de hele IMDb Top 250 ongeveer {n} keer te kijken","finish.pace_week":"Ongeveer {n} weken op je huidige tempo","finish.pace_week_one":"Ongeveer 1 week op je huidige tempo","finish.pace_month":"Ongeveer {n} maanden op je huidige tempo","finish.pace_month_one":"Ongeveer 1 maand op je huidige tempo","finish.pace_year":"Ongeveer {n} jaar op je huidige tempo","finish.pace_year_one":"Ongeveer 1 jaar op je huidige tempo","wrap.view.year":"Jaar","wrap.view.months":"Maanden","wrap.year.older":"Eerder jaar","wrap.year.newer":"Later jaar","wrap.page.year_overview":"Je jaar in het kort","wrap.page.year_overview_partial":"Je jaar tot nu toe","wrap.page.year_patterns":"Je jaar per maand","wrap.year.monthly":"Titels per maand","wrap.year.busiest_month":"Drukste maand: {month} \xB7 {n}","avg.spark":"Afleveringen en films per week in de afgelopen {n} weken","wrap.year.title":"Jaaroverzicht","wrap.year.insight_month":"Je drukste maand was {month}"};var wa={"card.name":"Statystyki Refract","card.description":"Czas ogl\u0105dania, biblioteka, seria dni i co obejrze\u0107 dalej z Twojego konta Refract.","empty.no_entity":"Wybierz encj\u0119 Refract, aby zacz\u0105\u0107.","empty.not_found":"Nie znaleziono encji Refract dla {entity}.","empty.nothing_up_next":"Nic na li\u015Bcie. Dodaj serial lub oznacz odcinek jako obejrzany.","hero.total":"\u0141\u0105czny czas ogl\u0105dania","hero.titles":"Tytu\u0142y","hero.movies":"Filmy","hero.tv_shows":"Seriale","hero.anime":"Anime","hero.games":"Gry","hero.episodes":"Odcinki","unit.month":"miesi\u0105ca","unit.month_few":"miesi\u0105ce","unit.month_many":"miesi\u0119cy","unit.month_one":"miesi\u0105c","unit.day":"dnia","unit.day_few":"dni","unit.day_many":"dni","unit.day_one":"dzie\u0144","unit.hour":"godziny","unit.hour_few":"godziny","unit.hour_many":"godzin","unit.hour_one":"godzina","unit.min":"min","unit.h":"h","header.last_watched":"Ostatnio obejrzane","library.title":"Biblioteka","library.titles":"tytu\u0142\xF3w","library.movies":"Filmy","library.shows":"Seriale","library.anime":"Anime","status.completed":"Obejrzane","status.up_to_date":"Na bie\u017C\u0105co","status.watchlist":"Do obejrzenia","status.in_progress":"W trakcie","status.on_hold":"Wstrzymane","status.dropped":"Porzucone","status.other":"Inne","watch.title":"Sp\u0119dzony czas","finish.title":"Do doko\u0144czenia","finish.none":"Nic do doko\u0144czenia","finish.movies":"{n} filmu do doko\u0144czenia","finish.movies_few":"{n} filmy do doko\u0144czenia","finish.movies_many":"{n} film\xF3w do doko\u0144czenia","finish.movies_one":"1 film do doko\u0144czenia","finish.shows":"{n} serialu do doko\u0144czenia","finish.shows_few":"{n} seriale do doko\u0144czenia","finish.shows_many":"{n} seriali do doko\u0144czenia","finish.shows_one":"1 serial do doko\u0144czenia","finish.anime":"{n} anime do doko\u0144czenia","finish.anime_few":"{n} anime do doko\u0144czenia","finish.anime_many":"{n} anime do doko\u0144czenia","finish.anime_one":"1 anime do doko\u0144czenia","streak.title":"Seria","streak.longest":"Najd\u0142u\u017Csza: {n} {unit}","streak.best":"Rekord {n}","streak.still_time":"dzisiaj jeszcze jest czas","streak.none":"Brak aktywnej serii","next.title":"Nast\u0119pne","next.progress":"{watched} z {aired} wyemitowanych odcink\xF3w","next.remaining":"Pozosta\u0142o: {n}","next.mark":"Oznacz jako obejrzane","next.confirm":"Oznaczy\u0107 jako obejrzane?","next.busy":"Oznaczanie\u2026","next.done":"Oznaczono","next.error":"Nie uda\u0142o si\u0119 oznaczy\u0107 jako obejrzane","avg.title":"\u015Arednia tygodniowo","avg.vs_previous":"w por\xF3wnaniu z poprzednimi 4 tygodniami","avg.estimated":"Oszacowano na podstawie Twojej \u015Bredniej d\u0142ugo\u015Bci","avg.items_unit":"tygodniowo","avg.items_line":"{n} odcinka i filmu tygodniowo","avg.items_line_few":"{n} odcinki i filmy tygodniowo","avg.items_line_many":"{n} odcink\xF3w i film\xF3w tygodniowo","avg.items_line_one":"1 odcinek lub film tygodniowo","days7.title":"Ostatnie 7 dni","days7.busiest":"Najaktywniejszy dzie\u0144 \xB7 {day}","days7.episodes":"Odcinki","days7.movies":"Filmy","days7.none":"Nic nie obejrzano w ci\u0105gu ostatnich 7 dni","catchup.title":"Zaleg\u0142o\u015Bci","catchup.pick":"Poka\u017C {title} w Nast\u0119pne","catchup.waiting":"wyemitowane odcinki czekaj\u0105","catchup.about":"oko\u0142o {time}","catchup.none":"Jeste\u015B na bie\u017C\u0105co","catchup.show_all":"Poka\u017C wszystkie ({n})","catchup.show_less":"Poka\u017C mniej","airing.title":"Emisje w tym tygodniu","airing.today":"Dzisiaj","airing.none":"Nic nie jest emitowane w ci\u0105gu najbli\u017Cszych 7 dni","airing.show_all":"Poka\u017C wszystkie ({n})","airing.show_less":"Poka\u017C mniej","upcoming.movies":"Nadchodz\u0105ce filmy","upcoming.games":"Nadchodz\u0105ce gry","upcoming.count":"Wkr\xF3tce: {n}","upcoming.out_today":"Premiera dzi\u015B","upcoming.theatrical":"W kinach","upcoming.digital":"Cyfrowo","upcoming.movies_none":"\u017Baden film z Twojej listy nie wychodzi w ci\u0105gu roku","upcoming.games_none":"\u017Badna planowana gra nie wychodzi w ci\u0105gu roku","badge.premiere":"Premiera","badge.finale":"Fina\u0142","badge.mid_finale":"Fina\u0142 po\u0142owy sezonu","badge.not_aired":"Niewyemitowany","badge.anime":"Anime","picks.title":"Najcz\u0119\u015Bciej ogl\u0105dane","picks.actor":"Aktor","picks.director":"Re\u017Cyser","picks.writer":"Scenarzysta","picks.decade":"Dekada","picks.genre":"Gatunek","picks.country":"Kraj","picks.sub":"{n} tytu\u0142u \xB7 {time}","picks.sub_few":"{n} tytu\u0142y \xB7 {time}","picks.sub_many":"{n} tytu\u0142\xF3w \xB7 {time}","picks.sub_one":"{n} tytu\u0142 \xB7 {time}","picks.based_on":"Na podstawie {n} z {total} tytu\u0142\xF3w","picks.building":"Wci\u0105\u017C w budowie","picks.progress":"Pobieranie szczeg\xF3\u0142\xF3w z TMDB \xB7 {n} z {total} tytu\u0142\xF3w","picks.progress_label":"Szczeg\xF3\u0142y pobrane z TMDB","picks.more":"Poka\u017C miejsca 2 i 3","picks.less":"Ukryj miejsca 2 i 3","picks.waiting":"Pobieranie szczeg\xF3\u0142\xF3w z TMDB. Uzupe\u0142ni si\u0119 podczas kolejnych aktualizacji.","picks.none":"Na razie nie ma nic do pokazania.","wrap.title":"Podsumowanie miesi\u0105ca","wrap.older":"Starszy miesi\u0105c","wrap.newer":"Nowszy miesi\u0105c","wrap.items":"Obejrzano: {n}","wrap.items_one":"Obejrzano: 1","wrap.tab.overview":"Przegl\u0105d","wrap.tab.tastes":"Gusta","wrap.tab.patterns":"Wzorce","wrap.tab.moments":"Momenty","wrap.hours":"Godziny","wrap.episodes":"Odcinki","wrap.movies":"Filmy","wrap.shows":"Seriale","wrap.anime":"Anime","wrap.vs":"{change} vs {month}","wrap.estimated":"Godziny oszacowano na podstawie \u015Brednich czas\xF3w trwania","wrap.split":"Co ogl\u0105dasz","wrap.genres":"Najcz\u0119stsze gatunki","wrap.genres_none":"Gatunki pojawi\u0105 si\u0119, gdy b\u0119d\u0105 dost\u0119pne szczeg\xF3\u0142y z TMDB","wrap.discovery":"Odkrycia","wrap.first_watch":"Pierwsze obejrzenie","wrap.rewatch":"Ponowne obejrzenie","wrap.new":"{n} nowych","wrap.revisited":"{n} powt\xF3rzonych","wrap.items_day":"Pozycji / dzie\u0144","wrap.hours_day":"Godzin / dzie\u0144","wrap.daily":"Dzienna aktywno\u015B\u0107","wrap.day":"{day}: {n}","wrap.busiest":"Najaktywniejszy dzie\u0144: {day} ({n})","wrap.busiest_one":"Najaktywniejszy dzie\u0144: {day} (1)","wrap.weekend":"W weekendy","wrap.streak":"Najlepsza seria","wrap.active":"Aktywne dni","wrap.active_value":"{n} z {total}","wrap.most_watched":"Najcz\u0119\u015Bciej ogl\u0105dane","wrap.games":"Gry","wrap.play_hours":"Godziny gry","wrap.games_played":"Rozegrane gry","wrap.binge":"Najd\u0142u\u017Cszy maraton","wrap.hours_short":"{n} godz.","wrap.episodes_n":"{n} odcinka","wrap.episodes_n_few":"{n} odcinki","wrap.episodes_n_many":"{n} odcink\xF3w","wrap.episodes_n_one":"1 odcinek","wrap.movie_once":"Film","wrap.plays":"Obejrzano {n} razy","wrap.firsts":"Nowo\u015Bci","wrap.first_from":"Pierwszy tytu\u0142 z kraju: {country}","wrap.firsts_none":"Brak nowych kraj\xF3w w tym miesi\u0105cu","wrap.firsts_waiting":"Szczeg\xF3\u0142y z TMDB s\u0105 jeszcze pobierane","wrap.none":"Brak zako\u0144czonego miesi\u0105ca z ogl\u0105daniem","wrap.so_far":"Do tej pory","wrap.day_of":"Dzie\u0144 {day} z {total}","wrap.page.overview_partial":"Tw\xF3j miesi\u0105c do tej pory","heatmap.title":"Ostatnie 12 miesi\u0119cy","heatmap.less":"Mniej","heatmap.more":"Wi\u0119cej","heatmap.items":"Pozycje","heatmap.none":"Nic nie obejrzano w ostatnich 12 miesi\u0105cach","wrap.page.overview":"Tw\xF3j miesi\u0105c w skr\xF3cie","wrap.page.tastes":"Twoje gusta","wrap.page.patterns":"Twoje wzorce","wrap.page.moments":"Twoje momenty","wrap.prev_page":"Poprzednia strona","wrap.next_page":"Nast\u0119pna strona","wrap.insight_new":"{pct}% Twoich seans\xF3w by\u0142o nowych","wrap.insight_weekday":"Tw\xF3j najaktywniejszy dzie\u0144 tygodnia to {weekday}","wrap.insight_top":"{title} to Tw\xF3j najcz\u0119\u015Bciej ogl\u0105dany tytu\u0142","empty.section":"Na razie nie ma tu nic do pokazania","unavailable.title":"Nie mo\u017Cna po\u0142\u0105czy\u0107 si\u0119 z Refract","unavailable.text":"Karta ponownie poka\u017Ce Twoje dane, gdy integracja b\u0119dzie mog\u0142a po\u0142\u0105czy\u0107 si\u0119 z Refract. Nie musisz tu nic robi\u0107.","unavailable.check":"Sprawd\u017A integracj\u0119","waiting.title":"Oczekiwanie na Refract","waiting.text":"Pierwsza aktualizacja jeszcze nie dotar\u0142a. Po uruchomieniu Home Assistant zwykle trwa to kilka sekund.","fun.months":"To oko\u0142o {n} miesi\u0105ca nieprzerwanego ogl\u0105dania","fun.months_few":"To oko\u0142o {n} miesi\u0105ce nieprzerwanego ogl\u0105dania","fun.months_many":"To oko\u0142o {n} miesi\u0119cy nieprzerwanego ogl\u0105dania","fun.months_one":"To oko\u0142o {n} miesi\u0105c nieprzerwanego ogl\u0105dania","fun.years":"To oko\u0142o {n} roku nieprzerwanego ogl\u0105dania","fun.years_few":"To oko\u0142o {n} lata nieprzerwanego ogl\u0105dania","fun.years_many":"To oko\u0142o {n} lat nieprzerwanego ogl\u0105dania","fun.days":"To oko\u0142o {n} dnia nieprzerwanego ogl\u0105dania","fun.days_few":"To oko\u0142o {n} dni nieprzerwanego ogl\u0105dania","fun.days_many":"To oko\u0142o {n} dni nieprzerwanego ogl\u0105dania","fun.days_one":"To oko\u0142o {n} dzie\u0144 nieprzerwanego ogl\u0105dania","fun.workweeks":"To oko\u0142o {n} tygodnia pracy w pe\u0142nym wymiarze","fun.workweeks_few":"To oko\u0142o {n} tygodnie pracy w pe\u0142nym wymiarze","fun.workweeks_many":"To oko\u0142o {n} tygodni pracy w pe\u0142nym wymiarze","fun.lotr":"Wystarczy na rozszerzon\u0105 trylogi\u0119 W\u0142adcy Pier\u015Bcieni oko\u0142o {n} razy","fun.flights":"Tyle czasu wystarczy, by oko\u0142o {n} razy oblecie\u0107 \u015Bwiat","fun.sleep_nights":"To oko\u0142o {n} nocy snu","fun.sleep_nights_few":"To oko\u0142o {n} noce snu","fun.sleep_nights_many":"To oko\u0142o {n} nocy snu","fun.sleep_years":"To oko\u0142o {n} roku snu przy 8 godzinach na dob\u0119","fun.sleep_years_few":"To oko\u0142o {n} lata snu przy 8 godzinach na dob\u0119","fun.sleep_years_many":"To oko\u0142o {n} lat snu przy 8 godzinach na dob\u0119","fun.sleep_years_one":"To oko\u0142o {n} rok snu przy 8 godzinach na dob\u0119","fun.movies":"To oko\u0142o {n} filmu o \u015Bredniej d\u0142ugo\u015Bci jeden po drugim","fun.movies_few":"To oko\u0142o {n} filmy o \u015Bredniej d\u0142ugo\u015Bci jeden po drugim","fun.movies_many":"To oko\u0142o {n} film\xF3w o \u015Bredniej d\u0142ugo\u015Bci jeden po drugim","fun.seasons":"To oko\u0142o {n} pe\u0142nego 22-odcinkowego sezonu","fun.seasons_few":"To oko\u0142o {n} pe\u0142ne 22-odcinkowe sezony","fun.seasons_many":"To oko\u0142o {n} pe\u0142nych 22-odcinkowych sezon\xF3w","fun.marathons":"Tyle czasu wystarczy na oko\u0142o {n} maratonu","fun.marathons_few":"Tyle czasu wystarczy na oko\u0142o {n} maratony","fun.marathons_many":"Tyle czasu wystarczy na oko\u0142o {n} maraton\xF3w","fun.moon":"Wystarczy na oko\u0142o {n} lotu w jedn\u0105 stron\u0119 na Ksi\u0119\u017Cyc","fun.moon_few":"Wystarczy na oko\u0142o {n} loty w jedn\u0105 stron\u0119 na Ksi\u0119\u017Cyc","fun.moon_many":"Wystarczy na oko\u0142o {n} lot\xF3w w jedn\u0105 stron\u0119 na Ksi\u0119\u017Cyc","fun.imdb":"Wystarczy, by obejrze\u0107 ca\u0142e IMDb Top 250 oko\u0142o {n} razy","fun.years_one":"To oko\u0142o {n} rok nieprzerwanego ogl\u0105dania","fun.workweeks_one":"To oko\u0142o {n} tydzie\u0144 pracy w pe\u0142nym wymiarze","fun.sleep_nights_one":"To oko\u0142o {n} noc snu","fun.movies_one":"To oko\u0142o {n} film o \u015Bredniej d\u0142ugo\u015Bci","fun.seasons_one":"To oko\u0142o {n} pe\u0142ny 22-odcinkowy sezon","fun.marathons_one":"Tyle czasu wystarczy na oko\u0142o {n} maraton","fun.moon_one":"Wystarczy na oko\u0142o {n} lot w jedn\u0105 stron\u0119 na Ksi\u0119\u017Cyc","finish.pace_week":"Oko\u0142o {n} tygodnia przy obecnym tempie","finish.pace_week_one":"Oko\u0142o tygodnia przy obecnym tempie","finish.pace_week_few":"Oko\u0142o {n} tygodni przy obecnym tempie","finish.pace_week_many":"Oko\u0142o {n} tygodni przy obecnym tempie","finish.pace_month":"Oko\u0142o {n} miesi\u0105ca przy obecnym tempie","finish.pace_month_one":"Oko\u0142o miesi\u0105ca przy obecnym tempie","finish.pace_month_few":"Oko\u0142o {n} miesi\u0119cy przy obecnym tempie","finish.pace_month_many":"Oko\u0142o {n} miesi\u0119cy przy obecnym tempie","finish.pace_year":"Oko\u0142o {n} roku przy obecnym tempie","finish.pace_year_one":"Oko\u0142o roku przy obecnym tempie","finish.pace_year_few":"Oko\u0142o {n} lat przy obecnym tempie","finish.pace_year_many":"Oko\u0142o {n} lat przy obecnym tempie","wrap.view.year":"Rok","wrap.view.months":"Miesi\u0105ce","wrap.year.older":"Wcze\u015Bniejszy rok","wrap.year.newer":"P\xF3\u017Aniejszy rok","wrap.page.year_overview":"Tw\xF3j rok w skr\xF3cie","wrap.page.year_overview_partial":"Tw\xF3j rok do tej pory","wrap.page.year_patterns":"Tw\xF3j rok w miesi\u0105cach","wrap.year.monthly":"Tytu\u0142y w miesi\u0105cu","wrap.year.busiest_month":"Najaktywniejszy miesi\u0105c: {month} \xB7 {n}","avg.spark":"Odcinki i filmy tygodniowo w ostatnich {n} tygodniach","wrap.year.title":"Podsumowanie roku","wrap.year.insight_month":"Tw\xF3j najaktywniejszy miesi\u0105c to {month}"};var fa={"card.name":"Estat\xEDsticas do Refract","card.description":"Tempo de visualiza\xE7\xE3o, biblioteca, sequ\xEAncia e o que ver a seguir na sua conta Refract.","empty.no_entity":"Escolha uma entidade Refract para come\xE7ar.","empty.not_found":"Nenhuma entidade Refract encontrada para {entity}.","empty.nothing_up_next":"Nada a seguir. Adicione uma s\xE9rie ou marque um epis\xF3dio como visto.","hero.total":"Tempo total de visualiza\xE7\xE3o","hero.titles":"T\xEDtulos","hero.movies":"Filmes","hero.tv_shows":"S\xE9ries","hero.anime":"Anime","hero.games":"Jogos","hero.episodes":"Epis\xF3dios","unit.month":"meses","unit.month_one":"m\xEAs","unit.day":"dias","unit.day_one":"dia","unit.hour":"horas","unit.hour_one":"hora","unit.min":"min","unit.h":"h","header.last_watched":"\xDAltimo visto","library.title":"Biblioteca","library.titles":"t\xEDtulos","library.movies":"Filmes","library.shows":"S\xE9ries","library.anime":"Anime","status.completed":"Visto","status.up_to_date":"Em dia","status.watchlist":"Para ver","status.in_progress":"Em andamento","status.on_hold":"Em pausa","status.dropped":"Abandonado","status.other":"Outro","watch.title":"Tempo dedicado","finish.title":"Ainda por terminar","finish.none":"Nada por terminar","finish.movies":"{n} filmes por terminar","finish.movies_one":"1 filme por terminar","finish.shows":"{n} s\xE9ries por terminar","finish.shows_one":"1 s\xE9rie por terminar","finish.anime":"{n} animes por terminar","finish.anime_one":"1 anime por terminar","streak.title":"Sequ\xEAncia","streak.longest":"Mais longa: {n} {unit}","streak.best":"Melhor {n}","streak.still_time":"ainda h\xE1 tempo hoje","streak.none":"Nenhuma sequ\xEAncia ativa","next.title":"A seguir","next.progress":"{watched} de {aired} epis\xF3dios exibidos","next.remaining":"{n} restantes","next.mark":"Marcar como visto","next.confirm":"Marcar como visto?","next.busy":"Marcando\u2026","next.done":"Marcado","next.error":"N\xE3o foi poss\xEDvel marcar como visto","avg.title":"M\xE9dia por semana","avg.vs_previous":"em rela\xE7\xE3o \xE0s 4 semanas anteriores","avg.estimated":"Estimado com base na sua dura\xE7\xE3o m\xE9dia","avg.items_unit":"por semana","avg.items_line":"{n} epis\xF3dios e filmes por semana","avg.items_line_one":"1 epis\xF3dio ou filme por semana","days7.title":"\xDAltimos 7 dias","days7.busiest":"Dia mais ativo \xB7 {day}","days7.episodes":"Epis\xF3dios","days7.movies":"Filmes","days7.none":"Nada visto nos \xFAltimos 7 dias","catchup.title":"Epis\xF3dios em atraso","catchup.pick":"Mostrar {title} em A seguir","catchup.waiting":"epis\xF3dios exibidos \xE0 espera","catchup.about":"cerca de {time}","catchup.none":"Est\xE1 tudo em dia","catchup.show_all":"Mostrar todos ({n})","catchup.show_less":"Mostrar menos","airing.title":"Exibi\xE7\xE3o esta semana","airing.today":"Hoje","airing.none":"Nada a ser exibido nos pr\xF3ximos 7 dias","airing.show_all":"Mostrar todos ({n})","airing.show_less":"Mostrar menos","upcoming.movies":"Pr\xF3ximos filmes","upcoming.games":"Pr\xF3ximos jogos","upcoming.count":"{n} em breve","upcoming.out_today":"Sai hoje","upcoming.theatrical":"Nos cinemas","upcoming.digital":"Digital","upcoming.movies_none":"Nenhum filme da sua lista estreia no pr\xF3ximo ano","upcoming.games_none":"Nenhum jogo planejado sai no pr\xF3ximo ano","badge.premiere":"Estreia","badge.finale":"Final","badge.mid_finale":"Final de meia temporada","badge.not_aired":"N\xE3o exibido","badge.anime":"Anime","picks.title":"Mais vistos","picks.actor":"Ator","picks.director":"Diretor","picks.writer":"Roteirista","picks.decade":"D\xE9cada","picks.genre":"G\xEAnero","picks.country":"Pa\xEDs","picks.sub":"{n} t\xEDtulos \xB7 {time}","picks.sub_one":"{n} t\xEDtulo \xB7 {time}","picks.based_on":"Baseado em {n} de {total} t\xEDtulos","picks.building":"Ainda em constru\xE7\xE3o","picks.progress":"Coletando detalhes do TMDB \xB7 {n} de {total} t\xEDtulos","picks.progress_label":"Detalhes coletados do TMDB","picks.more":"Mostrar as posi\xE7\xF5es 2 e 3","picks.less":"Ocultar as posi\xE7\xF5es 2 e 3","picks.waiting":"Coletando detalhes do TMDB. Isso ser\xE1 preenchido nas pr\xF3ximas atualiza\xE7\xF5es.","picks.none":"Ainda n\xE3o h\xE1 nada para mostrar.","wrap.title":"Resumo mensal","wrap.older":"M\xEAs anterior","wrap.newer":"M\xEAs seguinte","wrap.items":"{n} itens assistidos","wrap.items_one":"1 item assistido","wrap.tab.overview":"Vis\xE3o geral","wrap.tab.tastes":"Gostos","wrap.tab.patterns":"Padr\xF5es","wrap.tab.moments":"Momentos","wrap.hours":"Horas","wrap.episodes":"Epis\xF3dios","wrap.movies":"Filmes","wrap.shows":"S\xE9ries","wrap.anime":"Anime","wrap.vs":"{change} em rela\xE7\xE3o a {month}","wrap.estimated":"Horas estimadas com base em dura\xE7\xF5es m\xE9dias","wrap.split":"O que voc\xEA assistiu","wrap.genres":"Principais g\xEAneros","wrap.genres_none":"Os g\xEAneros aparecem quando os detalhes do TMDB estiverem dispon\xEDveis","wrap.discovery":"Descobertas","wrap.first_watch":"Primeira vez","wrap.rewatch":"Reassistido","wrap.new":"{n} novos","wrap.revisited":"{n} reassistidos","wrap.items_day":"Itens / dia","wrap.hours_day":"Horas / dia","wrap.daily":"Atividade di\xE1ria","wrap.day":"{day}: {n}","wrap.busiest":"Dia mais ativo: {day} \xB7 {n} itens","wrap.busiest_one":"Dia mais ativo: {day} \xB7 1 item","wrap.weekend":"Nos fins de semana","wrap.streak":"Melhor sequ\xEAncia","wrap.active":"Dias ativos","wrap.active_value":"{n} de {total}","wrap.most_watched":"Mais vistos","wrap.games":"Jogos","wrap.play_hours":"Horas jogadas","wrap.games_played":"Jogos jogados","wrap.binge":"Maior maratona","wrap.hours_short":"{n} h","wrap.episodes_n":"{n} epis\xF3dios","wrap.episodes_n_one":"1 epis\xF3dio","wrap.movie_once":"Filme","wrap.plays":"{n} exibi\xE7\xF5es","wrap.firsts":"Novidades","wrap.first_from":"Primeiro t\xEDtulo de {country}","wrap.firsts_none":"Nenhum pa\xEDs novo neste m\xEAs","wrap.firsts_waiting":"Ainda coletando detalhes do TMDB","wrap.none":"Ainda n\xE3o h\xE1 nenhum m\xEAs completo com atividade","wrap.so_far":"At\xE9 agora","wrap.day_of":"Dia {day} de {total}","wrap.page.overview_partial":"Seu m\xEAs at\xE9 agora","heatmap.title":"\xDAltimos 12 meses","heatmap.less":"Menos","heatmap.more":"Mais","heatmap.items":"Itens","heatmap.none":"Nada visto nos \xFAltimos 12 meses","wrap.page.overview":"Seu m\xEAs, resumido","wrap.page.tastes":"Seus gostos","wrap.page.patterns":"Seus padr\xF5es","wrap.page.moments":"Seus momentos","wrap.prev_page":"P\xE1gina anterior","wrap.next_page":"Pr\xF3xima p\xE1gina","wrap.insight_new":"{pct}% do que voc\xEA assistiu era novo","wrap.insight_weekday":"Seu dia da semana mais ativo foi {weekday}","wrap.insight_top":"{title} foi o seu t\xEDtulo mais visto","empty.section":"Ainda n\xE3o h\xE1 nada para mostrar aqui","unavailable.title":"N\xE3o foi poss\xEDvel acessar o Refract","unavailable.text":"O cart\xE3o volta a mostrar seus dados assim que a integra\xE7\xE3o conseguir acessar o Refract. N\xE3o h\xE1 nada a fazer aqui.","unavailable.check":"Verificar a integra\xE7\xE3o","waiting.title":"Aguardando o Refract","waiting.text":"A primeira atualiza\xE7\xE3o ainda n\xE3o chegou. Isso costuma levar alguns segundos ap\xF3s iniciar o Home Assistant.","fun.months":"S\xE3o cerca de {n} meses de visualiza\xE7\xE3o cont\xEDnua","fun.months_one":"\xC9 cerca de {n} m\xEAs de visualiza\xE7\xE3o cont\xEDnua","fun.years":"S\xE3o cerca de {n} anos de visualiza\xE7\xE3o cont\xEDnua","fun.days":"S\xE3o cerca de {n} dias de visualiza\xE7\xE3o cont\xEDnua","fun.days_one":"\xC9 cerca de {n} dia de visualiza\xE7\xE3o cont\xEDnua","fun.workweeks":"S\xE3o cerca de {n} semanas de trabalho em tempo integral","fun.lotr":"D\xE1 para ver a trilogia estendida de O Senhor dos An\xE9is cerca de {n} vezes","fun.flights":"Tempo suficiente para dar a volta ao mundo de avi\xE3o cerca de {n} vezes","fun.sleep_nights":"S\xE3o cerca de {n} noites de sono","fun.sleep_years":"S\xE3o cerca de {n} anos de sono, \xE0 raz\xE3o de 8 horas por noite","fun.sleep_years_one":"\xC9 cerca de {n} ano de sono, \xE0 raz\xE3o de 8 horas por noite","fun.movies":"S\xE3o cerca de {n} filmes de dura\xE7\xE3o m\xE9dia em sequ\xEAncia","fun.seasons":"S\xE3o cerca de {n} temporadas completas de 22 epis\xF3dios","fun.marathons":"Tempo suficiente para correr cerca de {n} maratonas","fun.moon":"D\xE1 para fazer cerca de {n} viagens s\xF3 de ida \xE0 Lua","fun.imdb":"D\xE1 para ver todo o Top 250 do IMDb cerca de {n} vezes","finish.pace_week":"Cerca de {n} semanas ao seu ritmo atual","finish.pace_week_one":"Cerca de 1 semana ao seu ritmo atual","finish.pace_month":"Cerca de {n} meses ao seu ritmo atual","finish.pace_month_one":"Cerca de 1 m\xEAs ao seu ritmo atual","finish.pace_year":"Cerca de {n} anos ao seu ritmo atual","finish.pace_year_one":"Cerca de 1 ano ao seu ritmo atual","wrap.view.year":"Ano","wrap.view.months":"Meses","wrap.year.older":"Ano anterior","wrap.year.newer":"Ano seguinte","wrap.page.year_overview":"O seu ano em resumo","wrap.page.year_overview_partial":"O seu ano at\xE9 agora","wrap.page.year_patterns":"O seu ano por meses","wrap.year.monthly":"T\xEDtulos por m\xEAs","wrap.year.busiest_month":"M\xEAs mais ativo: {month} \xB7 {n}","avg.spark":"Epis\xF3dios e filmes por semana nas \xFAltimas {n} semanas","wrap.year.title":"Resumo do ano","wrap.year.insight_month":"O seu m\xEAs mais ativo foi {month}"};var Re={"card.name":"Refract stats","card.description":"Watch time, library, streak and what to watch next from your Refract account.","empty.no_entity":"Choose a Refract entity to get started.","empty.not_found":"Couldn't find any Refract entities for {entity}.","empty.nothing_up_next":"Nothing up next. Add a show or mark an episode watched.","hero.total":"Total watch time","hero.titles":"Titles","hero.movies":"Movies","hero.tv_shows":"TV Shows","hero.anime":"Anime","hero.games":"Games","hero.episodes":"Episodes","unit.month":"months","unit.month_one":"month","unit.day":"days","unit.day_one":"day","unit.hour":"hours","unit.hour_one":"hour","unit.min":"min","unit.h":"h","header.last_watched":"Last watched","library.title":"Library","library.titles":"titles","library.movies":"Movies","library.shows":"TV shows","library.anime":"Anime","status.completed":"Watched","status.up_to_date":"Up to Date","status.watchlist":"Plan to Watch","status.in_progress":"Watching","status.on_hold":"On Hold","status.dropped":"Dropped","status.other":"Other","watch.title":"Time spent","finish.title":"Still to finish","finish.none":"Nothing left to finish","finish.movies":"{n} movies to finish","finish.movies_one":"1 movie to finish","finish.shows":"{n} TV shows to finish","finish.shows_one":"1 TV show to finish","finish.anime":"{n} anime to finish","finish.anime_one":"1 anime to finish","streak.title":"Streak","streak.longest":"Longest: {n} {unit}","streak.best":"Best {n}","streak.still_time":"still time today","streak.none":"No active streak","next.title":"Next up","next.progress":"{watched} of {aired} aired episodes","next.remaining":"{n} remaining","next.mark":"Mark watched","next.confirm":"Mark watched?","next.busy":"Marking\u2026","next.done":"Marked","next.error":"Couldn't mark watched","avg.title":"Average per week","avg.vs_previous":"vs previous 4 weeks","avg.estimated":"Estimated from your average runtime","avg.items_unit":"a week","avg.items_line":"{n} episodes and movies a week","avg.items_line_one":"1 episode or movie a week","days7.title":"Last 7 days","days7.busiest":"Busiest day \xB7 {day}","days7.episodes":"Episodes","days7.movies":"Movies","days7.none":"Nothing watched in the last 7 days","catchup.title":"Catch-up backlog","catchup.pick":"Show {title} in Next up","catchup.waiting":"aired episodes waiting","catchup.about":"about {time}","catchup.none":"You're all caught up","catchup.show_all":"Show all {n}","catchup.show_less":"Show less","airing.title":"Airing this week","airing.today":"Today","airing.none":"Nothing airing in the next 7 days","airing.show_all":"Show all {n}","airing.show_less":"Show less","upcoming.movies":"Upcoming movies","upcoming.games":"Upcoming games","upcoming.count":"{n} coming up","upcoming.out_today":"Out today","upcoming.theatrical":"In theaters","upcoming.digital":"Digital","upcoming.movies_none":"No watchlist movies coming out in the next year","upcoming.games_none":"No planned games coming out in the next year","badge.premiere":"Premiere","badge.finale":"Finale","badge.mid_finale":"Mid-season finale","badge.not_aired":"Not aired","badge.anime":"Anime","picks.title":"Most watched","picks.actor":"Actor","picks.director":"Director","picks.writer":"Writer","picks.decade":"Decade","picks.genre":"Genre","picks.country":"Country","picks.sub":"{n} titles \xB7 {time}","picks.sub_one":"{n} title \xB7 {time}","picks.based_on":"Based on {n} of {total} titles","picks.building":"Still building","picks.progress":"Collecting details from TMDB \xB7 {n} of {total} titles","picks.progress_label":"Details collected from TMDB","picks.more":"Show places 2 and 3","picks.less":"Hide places 2 and 3","picks.waiting":"Collecting details from TMDB. This fills in over the next few updates.","picks.none":"Nothing to show yet.","wrap.title":"Monthly wrap","wrap.older":"Older month","wrap.newer":"Newer month","wrap.items":"{n} items watched","wrap.items_one":"1 item watched","wrap.tab.overview":"Overview","wrap.tab.tastes":"Tastes","wrap.tab.patterns":"Patterns","wrap.tab.moments":"Moments","wrap.hours":"Hours","wrap.episodes":"Episodes","wrap.movies":"Movies","wrap.shows":"Shows","wrap.anime":"Anime","wrap.vs":"{change} vs {month}","wrap.estimated":"Hours are estimated from average runtimes","wrap.split":"What you watched","wrap.genres":"Top genres","wrap.genres_none":"Genres appear once TMDB details are available","wrap.discovery":"Discovery","wrap.first_watch":"First watch","wrap.rewatch":"Rewatch","wrap.new":"{n} new","wrap.revisited":"{n} revisited","wrap.items_day":"Items / day","wrap.hours_day":"Hours / day","wrap.daily":"Daily activity","wrap.day":"{day}: {n}","wrap.busiest":"Busiest day: {day} \xB7 {n} items","wrap.busiest_one":"Busiest day: {day} \xB7 1 item","wrap.weekend":"On weekends","wrap.streak":"Best streak","wrap.active":"Active days","wrap.active_value":"{n} of {total}","wrap.most_watched":"Most watched","wrap.games":"Games","wrap.play_hours":"Hours played","wrap.games_played":"Games played","wrap.binge":"Longest binge","wrap.hours_short":"{n} h","wrap.episodes_n":"{n} episodes","wrap.episodes_n_one":"1 episode","wrap.movie_once":"Movie","wrap.plays":"{n} plays","wrap.firsts":"Firsts","wrap.first_from":"First title from {country}","wrap.firsts_none":"No new countries this month","wrap.firsts_waiting":"Still collecting details from TMDB","wrap.none":"No completed month with watches yet","wrap.so_far":"So far","wrap.day_of":"Day {day} of {total}","wrap.page.overview_partial":"Your month so far","heatmap.title":"Last 12 months","heatmap.less":"Less","heatmap.more":"More","heatmap.items":"Items","heatmap.none":"Nothing watched in the last 12 months","wrap.page.overview":"Your month, wrapped","wrap.page.tastes":"Your tastes","wrap.page.patterns":"Your patterns","wrap.page.moments":"Your moments","wrap.prev_page":"Previous page","wrap.next_page":"Next page","wrap.insight_new":"{pct}% of your watches were brand new","wrap.insight_weekday":"Your busiest day of the week was {weekday}","wrap.insight_top":"{title} was your most watched title","empty.section":"Nothing to show here yet","unavailable.title":"Refract can't be reached","unavailable.text":"The card shows your data again as soon as the integration can reach Refract. There is nothing to do here.","unavailable.check":"Check the integration","waiting.title":"Waiting for Refract","waiting.text":"The first update has not arrived yet. This usually takes a few seconds after Home Assistant starts.","fun.months":"That's about {n} months of nonstop viewing","fun.months_one":"That's about {n} month of nonstop viewing","fun.years":"That's about {n} years of nonstop viewing","fun.days":"That's about {n} days of nonstop viewing","fun.days_one":"That's about {n} day of nonstop viewing","fun.workweeks":"That's about {n} full-time work weeks","fun.lotr":"Enough for the extended Lord of the Rings trilogy about {n} times","fun.flights":"Enough time to fly around the world about {n} times","fun.sleep_nights":"That's about {n} nights of sleep","fun.sleep_years":"That's about {n} years of sleep at 8 hours a night","fun.sleep_years_one":"That's about {n} year of sleep at 8 hours a night","fun.movies":"That's about {n} average movies back to back","fun.seasons":"That's about {n} full 22-episode TV seasons","fun.marathons":"Enough time to run about {n} marathons","fun.moon":"Enough for about {n} one-way trips to the Moon","fun.imdb":"Enough to watch the whole IMDb Top 250 about {n} times","finish.pace_week":"About {n} weeks at your current pace","finish.pace_week_one":"About 1 week at your current pace","finish.pace_month":"About {n} months at your current pace","finish.pace_month_one":"About 1 month at your current pace","finish.pace_year":"About {n} years at your current pace","finish.pace_year_one":"About 1 year at your current pace","wrap.view.year":"Year","wrap.view.months":"Months","wrap.year.older":"Earlier year","wrap.year.newer":"Later year","wrap.page.year_overview":"Your year, wrapped","wrap.page.year_overview_partial":"Your year so far","wrap.page.year_patterns":"Your year in months","wrap.year.monthly":"Items per month","wrap.year.busiest_month":"Busiest month: {month} \xB7 {n}","avg.spark":"Episodes and movies per week over the last {n} weeks","wrap.year.title":"Yearly wrap","wrap.year.insight_month":"Your busiest month was {month}"},va={en:Re,de:la,fr:ma,es:ua,it:ha,nl:ga,pt:fa,pl:wa},Zs=Object.keys(va);function C(s){return s?.locale?.language||s?.language||"en"}function _a(s){return va[C(s).split("-")[0]]??Re}function ba(s,a){for(let[e,i]of Object.entries(a))s=s.split(`{${e}}`).join(String(i));return s}function c(s,a,e={}){return ba(_a(s)[a]??Re[a]??a,e)}var ya=new Map;function hi(s,a){try{let e=ya.get(s);return e||ya.set(s,e=new Intl.PluralRules(s)),e.select(a)}catch{return a===1?"one":"other"}}function N(s,a,e,i={}){let t=hi(C(s).split("-")[0],e),n=_a(s),r=p=>t==="other"?p[a]:p[`${a}_${t}`]??p[a];return ba(r(n)??r(Re)??Re[a]??a,i)}var bt=864e5;function ye(s){if(!s)return;let a=s.state;if(a==="unknown"||a==="unavailable"||a===""||a==null)return;let e=Number(a);return Number.isFinite(e)?e:void 0}function ue(s){return!!s&&s.state!=="unavailable"&&s.state!=="unknown"}var ka=new Map,xa=new Map,$a=new Map;function w(s,a="en",e=0){try{let i=`${a}|${e}`,t=ka.get(i);return t||ka.set(i,t=new Intl.NumberFormat(a,{maximumFractionDigits:e})),t.format(s)}catch{return String(Math.round(s))}}function V(s,a){let e=`${s}|${JSON.stringify(a)}`,i=xa.get(e);return i||xa.set(e,i=new Intl.DateTimeFormat(s,a)),i}function kt(s,a){try{let e=$a.get(s);return e||$a.set(s,e=new Intl.DisplayNames([s],{type:"region"})),e.of(a.toUpperCase())}catch{return}}var Ma=30.4375,Ta=Ma*1440,gi={de:{mo:"Mon."},es:{mo:"m"},fr:{mo:"mois",d:"j"},it:{mo:"m",d:"g"},nl:{mo:"mnd",h:"u"},pl:{mo:"mies."},pt:{mo:"m"}},Z=(s,a,e)=>{let i=w(s,e),t=gi[e.split("-")[0]]?.[a]??a;return a==="mo"?{value:i,n:s,unit:"unit.month",short:t}:a==="d"?{value:i,n:s,unit:"unit.day",short:t}:a==="h"?{value:i,n:s,unit:"unit.hour",short:t}:{value:i,n:s,unit:"unit.min",short:t}};function Xe(s,a="days_hours",e="en"){let i=Math.max(0,Math.round(s)),t=Math.floor(i/1440),n=Math.floor(i%1440/60),r=i%60;if(a==="hours"){let p=Math.floor(i/60);return p>0?[Z(p,"h",e)]:[Z(r,"min",e)]}if(a==="months"){let p=Math.floor(i/Ta);if(p>=1){let o=i-p*Ta;return[Z(p,"mo",e),Z(Math.floor(o/1440),"d",e),Z(Math.floor(o%1440/60),"h",e)]}}return a==="auto"?t>=1?[Z(t,"d",e),Z(n,"h",e)]:n>=1?[Z(n,"h",e),Z(r,"min",e)]:[Z(r,"min",e)]:t>=1?[Z(t,"d",e),Z(n,"h",e)]:n>=1?[Z(n,"h",e)]:[Z(r,"min",e)]}function je(s,a="days_hours",e="en"){let i=a==="months"?"":" ";return Xe(s,a,e).map(t=>`${t.value}${i}${t.short}`).join(" ")}function Da(s){let a=s.reduce((r,p)=>r+p,0);if(a<=0)return s.map(()=>0);let e=s.map(r=>r/a*100),i=e.map(Math.floor),t=100-i.reduce((r,p)=>r+p,0),n=e.map((r,p)=>({i:p,frac:r-Math.floor(r)})).sort((r,p)=>p.frac-r.frac);for(let{i:r}of n){if(t<=0)break;i[r]+=1,t-=1}return i}function za(s,a=20,e=1.2,i=!1){let t=s.filter(l=>l.value>0);if(t.length===0)return"none";if(t.length===1)return t[0].color;let n=t.reduce((l,u)=>l+u.value,0),r=t.map(l=>Math.max(l.value/n,e/100)),p=r.reduce((l,u)=>l+u,0),o=[`${t[0].color} 0%`],h=0;for(let l=0;l<t.length-1;l++){h+=r[l]/p*100;let u=Math.round(h*1e3)/1e3;o.push(`${t[l].color} calc(${u}% - ${a}px)`,`${t[l+1].color} calc(${u}% + ${a}px)`)}return o.push(`${t[t.length-1].color} 100%`),`linear-gradient(${i?"in oklab ":""}to right, ${o.join(", ")})`}function Ne(s){let a=za(s);return a==="none"||!a.startsWith("linear-gradient")?`background:${a}`:`background:${a};background:${za(s,20,1.2,!0)}`}function Ea(s,a){if(!s||s<=0||!a||a<=0)return;let e=s/60/a;if(e<9)return{unit:"week",n:Math.max(1,Math.round(e))};let i=e/4.345;if(i<24)return{unit:"month",n:Math.max(2,Math.round(i))};let t=e/52.18;return{unit:"year",n:Math.round(t*2)/2}}function Ra(s,a,e,i=3){if(s.length<2)return[];let t=Math.min(...s),n=Math.max(...s),r=(a-2*i)/(s.length-1);return s.map((p,o)=>[Math.round((i+o*r)*100)/100,Math.round((n===t?e/2:e-i-(p-t)/(n-t)*(e-2*i))*100)/100])}var wi={workweeks:2400,lotr:726,flights:2670,movies:100,seasons:924,marathons:270,moon:3*1440,imdb:32500},fi=["months","workweeks","lotr","flights","sleep","movies","seasons","marathons","moon","imdb"];function _t(s,a,e){let i=C(s),t=(o,h,l=0)=>{let u=l?Math.round(h*10**l)/10**l:Math.round(h);return N(s,o,u,{n:w(h,i,l)})},n=e/1440;if(a==="months"){if(n<1)return;if(n<30)return t("fun.days",n);let o=n/Ma;return o<24?t("fun.months",o,1):t("fun.years",o/12,1)}if(a==="sleep"){let o=e/480;return o<365?o>=2?t("fun.sleep_nights",o):void 0:t("fun.sleep_years",o/365.25,1)}let r=wi[a];if(!r)return;let p=e/r;return p>=2?t(`fun.${a}`,p):void 0}function ja(s,a,e="rotate",i=Date.now()){if(!(a>=1440))return;if(e!=="rotate")return _t(s,e,a);let t=fi.filter(r=>_t(s,r,a));if(!t.length)return;let n=t[Math.floor(i/bt)%t.length];return _t(s,n,a)}function Aa(s,a){let e=V("en-CA",{timeZone:a,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(s),i=t=>Number(e.find(n=>n.type===t)?.value);return Math.round(Date.UTC(i("year"),i("month")-1,i("day"))/bt)}function Na(s){let{now:a,lastWatchedIso:e,current:i,timeZone:t,lang:n="en"}=s,r=Aa(a,t),p=e?new Date(e):void 0,o=p&&!isNaN(p.getTime())?Aa(p,t):void 0,h=V(n,{weekday:"narrow",timeZone:"UTC"}),l=[];for(let k=6;k>=0;k--){let v=r-k,z=o!==void 0&&i>0&&v<=o&&v>o-i;l.push({label:h.format(new Date(v*bt)),filled:z,today:k===0})}let u=l[6].filled;return{days:l,todayFilled:u,stillTimeToday:!u&&i>0&&o===r-1}}function ve(s,a){let e=V("en-CA",{timeZone:a,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(s),i=t=>e.find(n=>n.type===t)?.value??"";return`${i("year")}-${i("month")}-${i("day")}`}function Qe(s,a,e){return V(a,{weekday:e,timeZone:"UTC"}).format(new Date(`${s}T00:00:00Z`))}function Pa(s,a,e,i){let t=new Date(s);if(!Number.isNaN(t.getTime()))try{return V(a,{hour:"numeric",minute:"2-digit",timeZone:e,hour12:i}).format(t)}catch{return}}var Sa=new Map;function xt(s,a){let e=Date.parse(`${s}T00:00:00Z`),i=Date.parse(`${a}T00:00:00Z`);return Number.isFinite(e)&&Number.isFinite(i)?Math.round((i-e)/864e5):NaN}function Ca(s,a){let e=s,i="day";s>=60?(e=Math.round(s/30.44),i="month"):s>=14&&(e=Math.round(s/7),i="week");try{let t=Sa.get(a);return t||Sa.set(a,t=new Intl.RelativeTimeFormat(a,{numeric:"auto"})),t.format(e,i)}catch{return`+${s}d`}}var yi=/^\/t\/p\/[A-Za-z0-9_]{1,16}\/[A-Za-z0-9_-]{1,64}\.(?:jpg|jpeg|png|webp)$/;function W(s){if(typeof s!="string"||s.length>300)return;let a;try{a=new URL(s)}catch{return}return a.protocol==="https:"&&a.hostname==="image.tmdb.org"&&a.port===""&&a.username===""&&a.password===""&&a.search===""&&a.hash===""&&yi.test(a.pathname)&&s===a.href?s:void 0}var vi=/^\/store_item_assets\/steam\/apps\/\d{1,10}\/(?:[0-9a-f]{40}\/)?[A-Za-z0-9_]{1,80}\.(?:jpg|png|webp)$/,_i=/^(?:\?t=\d{1,12})?$/;function et(s){if(typeof s!="string"||s.length>300)return;let a;try{a=new URL(s)}catch{return}return a.protocol==="https:"&&a.hostname==="shared.akamai.steamstatic.com"&&a.port===""&&a.username===""&&a.password===""&&a.hash===""&&vi.test(a.pathname)&&_i.test(a.search)&&s===a.href?s:void 0}var bi=/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i,ki=/^(?:rgb|rgba|hsl|hsla)\(\s*[0-9a-z.%\s,/+-]{1,60}\)$/i,xi=/^var\(\s*--[a-z0-9-]{1,60}\s*(?:,\s*(?:#[0-9a-f]{3,8}|[a-z]{3,20})\s*)?\)$/i,$i=/^[a-z]{3,20}$/i;function Ia(s){if(typeof s!="string")return;let a=s.trim();if(!(!a||a.length>80))return bi.test(a)||ki.test(a)||xi.test(a)||$i.test(a)?a:void 0}function _e(s){return Number.isFinite(s)?Math.min(100,Math.max(0,s)):0}var be=["actor","director","writer","decade","genre","country"],Pe=["hero","watch_time","library","still_to_finish","streak","average","last_7_days","top_picks","monthly_wrap","year_heatmap","next_up","catchup","airing","upcoming_movies","upcoming_games"];function Ti(s){let a=[];if(Array.isArray(s))for(let e of s)Pe.includes(e)&&!a.includes(e)&&a.push(e);for(let e of Pe)a.includes(e)||a.push(e);return a}var zi=["hero","still_to_finish","next_up"];function Ai(s){let a=s??{};return a.section_order!==void 0&&a.section_order!==null||a.show_queue===!1||a.top_picks_items!==void 0&&a.top_picks_items!==null?!0:Pe.some(e=>a[`show_${e}`]===!1)}function tt(s){let a=s?.layout;return a==="full"||a==="compact"||a==="custom"?a:Ai(s)?"custom":"full"}function $t(s,a){if(s==="full")return[...Pe];if(s==="compact")return Pe.filter(i=>zi.includes(i));let e=i=>{let t=a[`show_${i}`];return t===void 0?Tt[`show_${i}`]!==!1:t!==!1};return Ti(a.section_order).filter(e)}var Tt={layout:"full",library_style:"list",watch_time_style:"list",duration_format:"months",fun_stat:!0,fun_stat_mode:"rotate",queue_length:5,airing_length:5,upcoming_length:5,show_hero:!0,show_watch_time:!0,show_library:!0,show_still_to_finish:!0,show_streak:!0,show_average:!0,show_last_7_days:!0,show_top_picks:!0,show_monthly_wrap:!0,show_year_heatmap:!0,show_backdrops:!0,wrap_style:"pages",wrap_year:"auto",show_next_up:!0,show_catchup:!0,show_airing:!0,show_upcoming_movies:!0,show_upcoming_games:!0,top_picks_items:[...be],show_posters:!0,show_actions:!1,confirm_actions:!0};function te(s){return s.tmdbId!==void 0?`tmdb:${s.tmdbId}`:s.refractId?`refract:${s.refractId}`:`title:${s.title.toLowerCase()}`}var y=s=>typeof s=="number"&&Number.isFinite(s)?s:void 0;function Oa(s){let a=y(s?.minutes);if(!(!s||typeof s!="object"||a===void 0||a<=0))return{minutes:a,sessions:y(s.sessions)??0,games:y(s.games)??0,top:(Array.isArray(s.top)?s.top:[]).filter(e=>typeof e?.title=="string"&&y(e.minutes)!==void 0).slice(0,3).map(e=>({title:e.title,minutes:e.minutes}))}}function Fa(s){let a=y(s?.count);if(!(typeof s?.title!="string"||a===void 0||a<2||typeof s.day!="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s.day)))return{title:s.title,anime:!!s.anime,count:a,day:s.day}}var at=s=>{let a=s.filter(e=>e!==void 0);return a.length?a.reduce((e,i)=>e+i,0):void 0};function zt(s,a){let e=s?.show??{},i=e.title??a;if(!i)return;let t=s?.next_episode??{};return{title:i,year:y(e.year),isAnime:!!e.is_anime,status:typeof s?.status=="string"?s.status:void 0,season:y(t.season),number:y(t.number),episodeName:typeof t.name=="string"?t.name:void 0,aired:t.aired!==!1,premiere:!!t.is_season_premiere,finale:!!t.is_season_finale,midFinale:!!t.is_mid_season_finale,airedEpisodes:y(s?.aired_episodes),remaining:y(s?.remaining_episodes),refractId:typeof e.ids?.refract=="string"?e.ids.refract:void 0,tmdbId:y(e.ids?.tmdb),posterUrl:W(s?.poster_url)}}var Ua=["completed","up_to_date","in_progress","planned","on_hold","dropped"],Si={watchlist:"planned",paused:"on_hold",onhold:"on_hold",abandoned:"dropped"};function Mi(s){if(!s||typeof s!="object"||Array.isArray(s))return;let a=new Map;for(let[i,t]of Object.entries(s)){let n=y(t);if(n===void 0||n<=0)continue;let r=i.trim().toLowerCase().replace(/[\s-]+/g,"_"),p=Si[r]??r;a.set(p,(a.get(p)??0)+n)}if(!a.size)return;let e=i=>{let t=Ua.indexOf(i);return t===-1?Ua.length:t};return[...a.entries()].map(([i,t])=>({key:i,count:t})).sort((i,t)=>e(i.key)-e(t.key)||i.key.localeCompare(t.key))}function Wa(s,a,e){let i=S=>{let A=a.entities[S];return A?s.states[A]:void 0},t=S=>ye(i(S)),n=Object.keys(a.entities).length>0,r=Object.values(a.entities).map(S=>s.states[S]?.state??"unavailable"),p=r.length===0||r.some(S=>S!=="unavailable"&&S!=="unknown")?"ok":r.some(S=>S==="unknown")?"waiting":"unavailable",o=pa(e.name??ca(s,a)),h=t("movies"),l=t("tv_shows"),u=t("anime"),k=t("library_total")??at([h,l,u]),v=t("completed"),z=t("in_progress"),E=t("up_to_date"),_=t("watchlist"),D=at([v,z,E,_]),M=k!==void 0&&D!==void 0?Math.max(0,k-D):void 0,P=Mi(i("library_total")?.attributes?.by_status),F=t("stats_watch_time_shows_minutes"),B=t("stats_watch_time_movies_minutes"),X=t("stats_watch_time_anime_minutes"),Y=t("stats_games_play_minutes"),U=t("stats_watch_time_total_minutes")??at([F,B,X]),j=i("last_watched"),H=ue(j)?{iso:j.state,title:typeof j.attributes.title=="string"?j.attributes.title:void 0,season:y(j.attributes.season),episode:y(j.attributes.episode)}:void 0,ae=t("stats_streak_current_days"),g=t("stats_streak_longest_days"),$=i("next_up"),x={kind:"hidden"};if($&&$.state!=="unavailable"){let S=ue($)?zt($.attributes,$.state):void 0;x=S?{kind:"item",item:S}:{kind:"empty"}}let b=x.kind==="item"?x.item:void 0,q,Q=i("last_7_days");if(ue(Q)&&Array.isArray(Q.attributes.days)){let S=Q.attributes.days.map(A=>({date:String(A?.date??""),episodes:y(A?.episodes)??0,movies:y(A?.movies)??0})).filter(A=>/^\d{4}-\d{2}-\d{2}$/.test(A.date));if(S.length){let A=Q.attributes.busiest_day;q={days:S,episodes:S.reduce((R,f)=>R+f.episodes,0),movies:S.reduce((R,f)=>R+f.movies,0),busiest:typeof A?.date=="string"&&y(A?.count)?{date:A.date,count:A.count}:void 0}}}let me,it=i("top_picks");if(ue(it)){let S=it.attributes,A={};for(let R of be){let f=(Array.isArray(S[R])?S[R]:[]).map(T=>typeof T?.name=="string"&&y(T?.hours)!==void 0?{name:T.name,hours:T.hours,titles:y(T.titles)??0,photoUrl:W(T.photo),code:typeof T.code=="string"&&T.code?T.code:void 0,decade:y(T.decade)}:void 0).filter(T=>!!T);f.length&&(A[R]=f)}me={titles:ye(it)??0,total:y(S.total)??0,pending:y(S.pending)??0,picks:A}}let St,Mt=i("monthly_wrap");if(ue(Mt)){let S=Mt.attributes,A=(Array.isArray(S.months)?S.months:[]).map(f=>{if(!(typeof f?.month!="string"||!/^\d{4}-\d{2}$/.test(f.month)||!Array.isArray(f.days)))return{month:f.month,items:y(f.items)??0,episodes:y(f.episodes)??0,movies:y(f.movies)??0,titles:y(f.titles)??0,showTitles:y(f.show_titles)??0,animeTitles:y(f.anime_titles)??0,movieTitles:y(f.movie_titles)??0,minutes:y(f.minutes)??0,estimated:!!f.estimated,partial:f.partial===!0?!0:void 0,elapsedDays:y(f.elapsed_days),days:f.days.map(T=>y(T)??0),activeDays:y(f.active_days)??0,weekendShare:y(f.weekend_share)??0,bestStreak:y(f.best_streak)??0,busiest:{day:typeof f.busiest?.day=="string"?f.busiest.day:"",count:y(f.busiest?.count)??0},firstWatch:y(f.first_watch)??0,rewatch:y(f.rewatch)??0,top:(Array.isArray(f.top)?f.top:[]).filter(T=>typeof T?.title=="string").map(T=>({title:T.title,kind:T.kind==="movie"?"movie":"show",anime:!!T.anime,count:y(T.count)??0,poster:W(T.poster)})),genres:(Array.isArray(f.genres)?f.genres:[]).filter(T=>typeof T?.name=="string").map(T=>({name:T.name,titles:y(T.titles)??0})),firsts:Array.isArray(f.firsts)?f.firsts.filter(T=>typeof T?.name=="string").map(T=>({code:String(T.code??""),name:T.name,title:String(T.title??"")})):void 0,games:Oa(f.games),binge:Fa(f.binge)}}).filter(f=>!!f),R=(Array.isArray(S.years)?S.years:[]).map(f=>{if(!(!Number.isInteger(f?.year)||!Array.isArray(f.months)||f.months.length!==12))return{year:f.year,items:y(f.items)??0,episodes:y(f.episodes)??0,movies:y(f.movies)??0,titles:y(f.titles)??0,showTitles:y(f.show_titles)??0,animeTitles:y(f.anime_titles)??0,movieTitles:y(f.movie_titles)??0,minutes:y(f.minutes)??0,estimated:!!f.estimated,months:f.months.map(T=>y(T)??0),activeDays:y(f.active_days)??0,weekendShare:y(f.weekend_share)??0,bestStreak:y(f.best_streak)??0,busiestDay:{day:typeof f.busiest_day?.day=="string"?f.busiest_day.day:"",count:y(f.busiest_day?.count)??0},busiestMonth:{month:y(f.busiest_month?.month)??1,count:y(f.busiest_month?.count)??0},firstWatch:y(f.first_watch)??0,rewatch:y(f.rewatch)??0,top:(Array.isArray(f.top)?f.top:[]).filter(T=>typeof T?.title=="string").map(T=>({title:T.title,kind:T.kind==="movie"?"movie":"show",anime:!!T.anime,count:y(T.count)??0,poster:W(T.poster)})),genres:(Array.isArray(f.genres)?f.genres:[]).filter(T=>typeof T?.name=="string").map(T=>({name:T.name,titles:y(T.titles)??0})),partial:f.partial===!0?!0:void 0,elapsedDays:y(f.elapsed_days),games:Oa(f.games),binge:Fa(f.binge)}}).filter(f=>!!f);St={months:A,years:R,pending:y(S.pending)??0,firstsReady:!!S.firsts_ready}}let Dt,ne=i("average_per_week");if(ne&&ne.state!=="unavailable"){let S=ye(ne),A=y(ne.attributes.items_per_week);if(S!==void 0||A!==void 0){let R=ne.attributes.change_percent;Dt={hours:S,itemsPerWeek:A,changePct:typeof R=="number"?R:null,estimated:ne.attributes.estimated!==!1,...Array.isArray(ne.attributes.weekly)?{weekly:ne.attributes.weekly.map(f=>Math.max(0,y(f)??0))}:{}}}}let Ce,re=i("catch_up");if(re&&re.state!=="unavailable"&&re.state!=="unknown"){let S=ye(re)??0,A=Array.isArray(re.attributes.shows)?re.attributes.shows:[],R=new Map,f=i("shows_waiting");if(f&&Array.isArray(f.attributes.items))for(let I of f.attributes.items){let O=zt(I);O&&R.set(te(O),O)}let T=A.map(I=>{let O=y(I?.remaining);if(typeof I?.title!="string"||O===void 0)return;let nt=W(I.poster_url),Nt=typeof I.refract_id=="string"&&I.refract_id?I.refract_id:void 0,Pt={title:I.title,year:y(I.year),remaining:O,aired:y(I.aired_episodes),isAnime:!!I.is_anime,tmdbId:y(I.tmdb_id),refractId:Nt,posterUrl:nt},K=zt({show:{title:I.title,year:I.year,is_anime:I.is_anime,ids:{tmdb:I.tmdb_id,refract:Nt}},next_episode:I.next_episode,aired_episodes:I.aired_episodes,remaining_episodes:O,poster_url:nt});return K&&(K.season===void 0||K.number===void 0)&&(K=void 0),K??=R.get(te(Pt)),K&&(K.season===void 0||K.number===void 0)&&(K=void 0),K&&(K={...K,posterUrl:nt??K.posterUrl,remaining:K.remaining??O}),{...Pt,next:K}}).filter(I=>!!I);Ce={total:S,minutes:y(re.attributes.estimated_minutes),showCount:y(re.attributes.show_count)??T.length,shows:T}}if(x.kind==="item"&&x.item.remaining===0){let S=te(x.item),A=Ce?.shows.find(R=>R.next&&te(R)!==S)?.next;x=A?{kind:"item",item:A}:{kind:"empty"},b=x.kind==="item"?x.item:void 0}let Et,st=i("still_to_finish");if(ue(st)){let S=st.attributes,A=R=>({count:Math.max(0,y(R?.count)??0),minutes:y(R?.minutes),episodes:y(R?.episodes),notStarted:y(R?.not_started),started:y(R?.started),unknown:y(R?.unknown_episodes)});Et={minutes:ye(st),movies:A(S.movies),shows:A(S.shows),anime:A(S.anime),estimated:S.estimated!==!1,unknownShows:y(S.unknown_episode_shows)??0}}let Rt,ke=i("airing_this_week");ke&&ke.state!=="unavailable"&&ke.state!=="unknown"&&(Rt=(Array.isArray(ke.attributes.episodes)?ke.attributes.episodes:[]).map(A=>typeof A?.show=="string"&&/^\d{4}-\d{2}-\d{2}$/.test(String(A?.date))?{date:A.date,show:A.show,season:y(A.season),number:y(A.number),title:typeof A.title=="string"?A.title:void 0,isAnime:!!A.is_anime,premiere:!!A.premiere,finale:!!A.finale,airAt:typeof A.air_at=="string"&&A.air_at?A.air_at:void 0}:void 0).filter(A=>!!A));let jt=(S,A,R,f)=>{let T=i(S);return!T||T.state==="unavailable"||T.state==="unknown"?void 0:(Array.isArray(T.attributes[A])?T.attributes[A]:[]).map(O=>typeof O?.title=="string"&&O.title&&/^\d{4}-\d{2}-\d{2}$/.test(String(O?.date))?{title:O.title,date:O.date,kind:O.kind==="theatrical"||O.kind==="digital"?O.kind:void 0,image:R(O[f])}:void 0).filter(O=>!!O)},Ba=jt("upcoming_movies","movies",W,"poster"),Ha=jt("upcoming_games","games",et,"cover"),Ga=!!b?.posterUrl||!!Ce?.shows.some(S=>S.posterUrl);return{found:n,status:p,accountMain:o.main,accountSub:o.sub,last:H,minutes:{total:U,shows:F,movies:B,anime:X,games:Y},library:{total:k,movies:h,shows:l,anime:u,completed:v,inProgress:z,upToDate:E,watchlist:_,other:M,statuses:P},moviesWatched:t("stats_movies_watched"),episodesWatched:at([t("stats_shows_episodes_watched"),t("stats_anime_episodes_watched")]),showTitlesWatched:t("stats_shows_titles"),animeTitlesWatched:t("stats_anime_titles"),gamesPlayed:t("stats_games_played"),streak:ae!==void 0?{current:ae,longest:Math.max(g??ae,ae)}:void 0,next:x,last7:q,topPicks:me,wrap:St,average:Dt,catchup:Ce,finish:Et,airing:Rt,upcomingMovies:Ba,upcomingGames:Ha,hasPosters:Ga}}var La=Fe`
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
`,dn=Fe`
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
`;var L=class extends pe{constructor(){super(...arguments);this._catchupExpanded=!1;this._airingExpanded=!1;this._upcomingExpanded={};this._openPicks=[];this._wrapView="month";this._wrapTab="overview";this._actionState="idle";this._actionError="";this._swipedAt=0;this._discAt=0;this._actionTarget=""}static async getConfigElement(){return await Ve(),document.createElement(qe)}static getStubConfig(e){let i=e?.entities??{},t=Object.keys(i).filter(o=>o.startsWith("sensor.")&&i[o].platform===we),n=Object.keys(e?.states??{}).filter(o=>o.startsWith("sensor.refract_")),r=t.length?t:n;return{entity:r.find(o=>o.endsWith("_next_up"))??r[0]??""}}setConfig(e){if(!e||typeof e!="object")throw new Error("Invalid configuration");let i=Object.fromEntries(Object.entries(e).filter(([,t])=>t!=null));i.show_queue!==void 0&&i.show_catchup===void 0&&(i.show_catchup=i.show_queue),this._config=e,this._cfg={...Tt,...i},this._disc=void 0}getCardSize(){if(!this._cfg)return 12;let e=this._cfg,i={hero:3,watch_time:2,library:2,still_to_finish:3,streak:3,average:0,last_7_days:3,top_picks:6,monthly_wrap:7,year_heatmap:5,next_up:3,catchup:2+Math.min(e.queue_length,5),airing:2+Math.min(e.airing_length,5),upcoming_movies:1+Math.ceil(Math.min(e.upcoming_length,5)*1.5),upcoming_games:1+Math.ceil(Math.min(e.upcoming_length,5)*1.5)};return this._only?Math.max(1,i[this._only]||i.streak):1+$t(tt(this._config),e).reduce((n,r)=>n+i[r],0)}getGridOptions(){return{columns:12,min_columns:6,rows:"auto"}}shouldUpdate(e){if(!this._config||!this.hass)return!1;if([...e.keys()].some(n=>n!=="hass"))return!0;let t=e.get("hass");if(!t||t.locale!==this.hass.locale||t.entities!==this.hass.entities||t.devices!==this.hass.devices)return!0;for(let n of Object.values(this._discovery().entities))if(t.states[n]!==this.hass.states[n])return!0;return!1}disconnectedCallback(){super.disconnectedCallback(),window.clearTimeout(this._actionTimer)}_discovery(){let e=this.hass,i=this._config;return(!this._disc||!this._discFor||this._discFor.config!==i||this._discFor.entities!==e.entities||this._discFor.devices!==e.devices||Object.keys(this._disc.entities).length===0&&Date.now()-this._discAt>5e3)&&(this._disc=oa(e,i),this._discFor={config:i,entities:e.entities,devices:e.devices},this._discAt=Date.now()),this._disc}updated(e){super.updated?.(e),this.renderRoot?.querySelectorAll(".hm-scroll:not([data-init])").forEach(i=>{i.scrollLeft=i.scrollWidth,i.setAttribute("data-init","1")})}render(){if(!this._config||!this.hass)return m;let e=this._cfg;if(!e.entity&&!e.device_id&&!e.entities)return this._message(c(this.hass,"empty.no_entity"));let i=this._discovery(),t=Wa(this.hass,i,e);if(!t.found)return this._message(c(this.hass,"empty.not_found",{entity:e.entity??e.device_id??""}));if(t.status!=="ok")return this._unreachable(t.status);let n=e.show_posters&&t.hasPosters,r={hero:()=>this._hero(t),watch_time:()=>this._watchTime(t),still_to_finish:()=>this._finish(t),library:()=>this._library(t),streak:()=>t.streak?this._streak(t):m,average:()=>this._average(t),last_7_days:()=>this._last7(t),top_picks:()=>this._topPicks(t),monthly_wrap:()=>this._monthlyWrap(t),year_heatmap:()=>this._yearHeatmap(t),next_up:()=>this._next(t,n),catchup:()=>this._catchup(t,n),airing:()=>this._airing(t),upcoming_movies:()=>this._upcoming("movies",t.upcomingMovies),upcoming_games:()=>this._upcoming("games",t.upcomingGames)};if(this._only){let l=r[this._only]();return d`<ha-card class="single single-${this._only}" style=${G(this._colorVars())}>
        ${e.name?d`<div class="single-title">${e.name}</div>`:m}
        ${l===m?d`<div class="empty">${c(this.hass,"empty.section")}</div>`:l}
      </ha-card>`}let p=[],o=[],h=()=>{o.length&&p.push(d`<div class="grid">${o}</div>`),o=[]};for(let l of $t(tt(this._config),e)){let u=r[l]();u!==m&&(l==="streak"||l==="average"?o.push(u):(h(),p.push(u)))}return h(),d`<ha-card style=${G(this._colorVars())}> ${this._header(t)} ${p} </ha-card>`}_unreachable(e){let i=e==="waiting"?"waiting":"unavailable",t=this.hass?.user?.is_admin,n=()=>{window.history.pushState(null,"","/config/integrations/integration/refract"),window.dispatchEvent(new CustomEvent("location-changed",{detail:{replace:!1}}))};return d`<ha-card class="${this._only?"single":""} unreachable">
      <div class="unreachable-body" role="status">
        <ha-icon icon=${e==="waiting"?"mdi:timer-sand":"mdi:cloud-off-outline"}></ha-icon>
        <div class="unreachable-title">${c(this.hass,`${i}.title`)}</div>
        <div class="unreachable-text">${c(this.hass,`${i}.text`)}</div>
        ${t&&e==="unavailable"?d`<button type="button" class="unreachable-button" @click=${n}>${c(this.hass,"unavailable.check")}</button>`:m}
      </div>
    </ha-card>`}_message(e){return d`<ha-card><div class="empty" style="padding:16px">${e}</div></ha-card>`}_colorVars(){let e=this._cfg,i={},t=(n,r)=>{let p=Ia(r);p&&(i[n]=p)};return t("--refract-color-movies",e.color_movies),t("--refract-color-shows",e.color_shows),t("--refract-color-anime",e.color_anime),t("--refract-color-games",e.color_games),t("--refract-color-accent",e.color_accent),i}_header(e){let i=e.last,t=i?.season!==void 0&&i?.episode!==void 0?` S${i.season} E${i.episode}`:"";return d`<div class="header">
      <div class="brand">
        <ha-icon icon="mdi:chart-donut"></ha-icon>
        <span class="name">${e.accountMain}</span>
        ${e.accountSub?d`<span class="sub">${e.accountSub}</span>`:m}
      </div>
      ${i?d`<span class="last" title="${c(this.hass,"header.last_watched")}">
            ${i.title?d`${i.title}${t} · `:m}<ha-relative-time
              .hass=${this.hass}
              .datetime=${i.iso}
            ></ha-relative-time>
          </span>`:m}
    </div>`}_hero(e){let i=C(this.hass),t=this._cfg,n=e.minutes.total,p=[[c(this.hass,"hero.titles"),e.library.total],[c(this.hass,"hero.movies"),e.moviesWatched],[c(this.hass,"hero.tv_shows"),e.showTitlesWatched],[c(this.hass,"hero.anime"),e.animeTitlesWatched],[c(this.hass,"hero.games"),e.gamesPlayed],[c(this.hass,"hero.episodes"),e.episodesWatched]].filter(([,l])=>l!==void 0),o=p.length<=3?Math.max(1,p.length):p.length===4?2:3;if(n===void 0&&p.length===0)return m;let h=t.fun_stat&&n!==void 0?ja(this.hass,n,t.fun_stat_mode):void 0;return d`<div>
      <div class="hero">
        ${n!==void 0?d`<div class="hero-main">
              <div class="label">${c(this.hass,"hero.total")}</div>
              <div class="big ${t.duration_format==="months"?"short":""}">
                ${Xe(n,t.duration_format,i).map((l,u)=>d`<span class="part"
                        ><span class="num ${u>0?"second":""}">${l.value}</span>
                        <span class="unit">${t.duration_format==="months"?l.short:N(this.hass,l.unit,l.n)}</span></span
                      >
                    `)}
              </div>
              ${h?d`<div class="fun"><ha-icon icon="mdi:shimmer"></ha-icon><span>${h}</span></div>`:m}
            </div>`:m}
        ${p.length?d`<div class="tiles" style="--cols:${o}">
              ${p.map(([l,u])=>d`<div class="tile">
                    <div class="label">${l}</div>
                    <div class="value">${w(u,i)}</div>
                  </div>`)}
            </div>`:m}
      </div>
    </div>`}_library(e){let i=C(this.hass),t=e.library,n={completed:"var(--c-completed)",up_to_date:"var(--c-up-to-date)",in_progress:"var(--c-in-progress)",planned:"var(--c-watchlist)",on_hold:"var(--c-on-hold)",dropped:"var(--c-dropped)"},r={planned:"status.watchlist"},p=k=>{let v=r[k]??`status.${k}`,z=c(this.hass,v);if(z!==v)return z;let E=k.replace(/_/g," ");return E.charAt(0).toUpperCase()+E.slice(1)},o=t.statuses?t.statuses.map(k=>[p(k.key),k.count,n[k.key]??"var(--track)"]):[["status.completed",t.completed,"var(--c-completed)"],["status.up_to_date",t.upToDate,"var(--c-up-to-date)"],["status.in_progress",t.inProgress,"var(--c-in-progress)"],["status.watchlist",t.watchlist,"var(--c-watchlist)"],["status.other",t.other&&t.other>0?t.other:void 0,"var(--track)"]].filter(([,k])=>k!==void 0).map(([k,v,z])=>[c(this.hass,k),v,z]);if(!o.length)return m;let h=this._cfg.library_style==="list",l=o.reduce((k,[,v])=>k+v,0),u=d`<div
      class="status-bar ${h?"spaced":""}"
      style=${Ne(o.map(([,k,v])=>({value:k,color:v})))}
      role="img"
      aria-label=${o.map(([k,v])=>`${k} ${v}`).join(", ")}
    >
    </div>`;return d`<div class="panel library">
      <div class="label" style="margin-bottom:${h?12:10}px">${c(this.hass,"library.title")}</div>
      ${u}
      ${h?d`<div class="stat-list">
            ${o.map(([k,v,z])=>d`<div class="stat-row">
                <span class="stat-dot" style="background:${z}"></span>
                <span class="stat-name">${k}</span>
                <b class="stat-count">${w(v,i)}</b>
                <span class="stat-pct">${l?Math.round(v/l*100):0}%</span>
              </div>`)}
          </div>`:d`<div class="status-legend">
            ${o.map(([k,v,z])=>d`<span><span class="swatch sm" style="background:${z}"></span>${k} · ${w(v,i)}</span>`)}
          </div>`}
    </div>`}_timeZone(){return this.hass.locale?.time_zone==="server"?this.hass.config?.time_zone:void 0}_hour12(){let e=this.hass.locale?.time_format;return e==="12"?!0:e==="24"?!1:void 0}_streak(e){let i=C(this.hass),t=e.streak,n=N(this.hass,"unit.day",t.current),r=Na({now:new Date,lastWatchedIso:e.last?.iso,current:t.current,timeZone:this._timeZone(),lang:i}),p=t.current===0?c(this.hass,"streak.none"):[c(this.hass,"streak.longest",{n:t.longest,unit:N(this.hass,"unit.day",t.longest)}),r.stillTimeToday?c(this.hass,"streak.still_time"):""].filter(Boolean).join(" \xB7 ");return d`<div class="panel streak">
      <div class="label">${c(this.hass,"streak.title")}</div>
      <div class="metric">${w(t.current,i)} <span class="unit">${n}</span></div>
      <div class="dots" role="img" aria-label="${t.current} ${n}">
        ${r.days.map(o=>d`<div class="dot-col ${o.today?"today":""}">
              <span class="dot ${o.filled?"filled":"open"} ${o.today?"today":""}"></span>${o.label}
            </div>`)}
      </div>
      <div class="streak-foot">${p}</div>
    </div>`}_average(e){let i=e.average;if(!i)return m;let t=C(this.hass),n;if(i.hours!==void 0)n=d`${w(i.hours,t,1)} <span class="unit">${c(this.hass,"unit.h")}</span>`;else if(i.itemsPerWeek!==void 0)n=d`${w(i.itemsPerWeek,t,1)} <span class="unit">${c(this.hass,"avg.items_unit")}</span>`;else return m;let r=i.changePct,p=r==null?m:d`<div class="trend ${r>0?"up":r<0?"down":""}">
            ${r>0?"\u25B2":r<0?"\u25BC":"\u2013"} ${Math.abs(r)}% ${c(this.hass,"avg.vs_previous")}
          </div>`;return d`<div class="panel average">
      <div class="label">${c(this.hass,"avg.title")}</div>
      <div class="metric" title=${i.estimated&&i.hours!==void 0?c(this.hass,"avg.estimated"):""}>
        ${i.hours!==void 0&&i.estimated?d`<span class="approx">~</span>`:m}${n}
      </div>
      <div class="avg-mid">
        ${i.hours!==void 0&&i.itemsPerWeek!==void 0?d`<div class="avg-items">
              ${N(this.hass,"avg.items_line",Math.round(i.itemsPerWeek*10)/10,{n:w(i.itemsPerWeek,t,1)})}
            </div>`:m}
      </div>
      ${this._spark(i)} ${p}
    </div>`}_spark(e){let i=e.weekly;if(!i||i.length<4||i.every(l=>l===0))return m;let t=120,n=28,r=Ra(i,t,n),p=r.map(([l,u])=>`${l},${u}`).join(" "),o=r[r.length-1],h=N(this.hass,"avg.spark",i.length,{n:i.length});return d`<div class="spark-wrap">
      <svg class="spark" viewBox="0 0 ${t} ${n}" preserveAspectRatio="none" role="img" aria-label=${h}>
        <title>${h}</title>
        <polyline points=${p} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
      </svg>
      <span class="spark-end" style=${G({left:`${o[0]/t*100}%`,top:`${o[1]/n*100}%`})}></span>
    </div>`}_last7(e){let i=e.last7;if(!i)return m;let t=C(this.hass),n=ve(new Date,this._timeZone()),r=i.days.map(u=>u.episodes+u.movies),p=Math.max(1,...r),o=84,h=i.busiest?Qe(i.busiest.date,t,"long"):void 0,l=`${c(this.hass,"days7.episodes")} ${i.episodes}, ${c(this.hass,"days7.movies")} ${i.movies}`;return d`<div class="panel last7">
      <div class="panel-head">
        <span class="label">${c(this.hass,"days7.title")}</span>
        ${h?d`<span class="badge accent">${c(this.hass,"days7.busiest",{day:h})}</span>`:m}
      </div>
      <div class="bars" role="img" aria-label=${l}>
        ${i.days.map((u,k)=>{let v=r[k],z=v===0?3:Math.max(8,Math.round(v/p*o));return d`<div class="day ${u.date===n?"today":""}">
            <div class="slot">
              ${v>0?d`<span class="day-count">${w(v,t)}</span>`:m}
              <div class="bar ${v===0?"empty":""}" style="height:${z}px">
                ${u.movies?d`<span class="seg movies" style="flex:${u.movies} 1 0"></span>`:m}
                ${u.episodes?d`<span class="seg shows" style="flex:${u.episodes} 1 0"></span>`:m}
              </div>
            </div>
            <span class="day-label">${Qe(u.date,t,"narrow")}</span>
          </div>`})}
      </div>
      <div class="legend-row">
        <span><span class="swatch" style="background:var(--c-shows)"></span>${c(this.hass,"days7.episodes")} <b>${w(i.episodes,t)}</b></span>
        <span><span class="swatch" style="background:var(--c-movies)"></span>${c(this.hass,"days7.movies")} <b>${w(i.movies,t)}</b></span>
      </div>
      ${i.episodes+i.movies===0?d`<div class="empty">${c(this.hass,"days7.none")}</div>`:m}
    </div>`}_watchTime(e){let i=C(this.hass),t=this._cfg.duration_format,n=[{key:"library.shows",minutes:e.minutes.shows,color:"var(--c-shows)"},{key:"library.movies",minutes:e.minutes.movies,color:"var(--c-movies)"},{key:"library.anime",minutes:e.minutes.anime,color:"var(--c-anime)"},{key:"hero.games",minutes:e.minutes.games&&e.minutes.games>0?e.minutes.games:void 0,color:"var(--c-games)"}].filter(o=>o.minutes!==void 0);if(!n.length)return m;let r=Da(n.map(o=>o.minutes)),p=this._cfg.watch_time_style==="list";return d`<div class="panel">
      <div class="label" style="margin-bottom:${p?12:8}px">${c(this.hass,"watch.title")}</div>
      <div
        class="stack ${p?"spaced":""}"
        style=${Ne(n.map(o=>({value:o.minutes,color:o.color})))}
        role="img"
        aria-label=${n.map((o,h)=>`${c(this.hass,o.key)} ${r[h]}%`).join(", ")}
      >
      </div>
      ${p?d`<div class="stat-list">
            ${n.map((o,h)=>d`<div class="stat-row">
                <span class="stat-dot" style="background:${o.color}"></span>
                <span class="stat-name">${c(this.hass,o.key)}</span>
                <b class="stat-count">${je(o.minutes,t,i)}</b>
                <span class="stat-pct">${r[h]}%</span>
              </div>`)}
          </div>`:d`<div class="watch-cols ${n.length===4?"four":""}">
            ${n.map((o,h)=>d`<div class="watch-col">
                  <div class="row"><span class="swatch" style="background:${o.color}"></span>${c(this.hass,o.key)} · ${r[h]}%</div>
                  <div class="value">${je(o.minutes,t,i)}</div>
                </div>`)}
          </div>`}
    </div>`}_finish(e){let i=e.finish;if(!i)return m;let t=C(this.hass),n=this._cfg.duration_format,r=(l,u)=>N(this.hass,l,u,{n:w(u,t)}),p=l=>l===void 0?"":je(l,n,t),o=[{key:"finish.movies",group:i.movies,color:"var(--c-movies)"},{key:"finish.shows",group:i.shows,color:"var(--c-shows)"},{key:"finish.anime",group:i.anime,color:"var(--c-anime)"}].filter(l=>l.group.count>0),h=i.minutes;return d`<div class="panel finish">
      <div class="label">${c(this.hass,"finish.title")}</div>
      ${o.length?d`${h!==void 0&&h>0?d`<div class="big finish-big ${n==="months"?"short":""}">
                    ${Xe(h,n,t).map((l,u)=>d`<span class="part"
                            ><span class="num ${u>0?"second":""}">${l.value}</span>
                            <span class="unit">${n==="months"?l.short:N(this.hass,l.unit,l.n)}</span></span
                          >
                        `)}
                  </div>`:m}
            ${this._pace(e)}
            <div class="finish-rows">
              ${o.map(l=>{let u=l.group;return d`<div class="finish-row">
                  <div class="finish-name">${r(l.key,u.count)}</div>
                  ${u.minutes!==void 0&&u.minutes>0?d`<span class="finish-time" style="color:${l.color}">${p(u.minutes)}</span>`:m}
                </div>`})}
            </div>`:d`<div class="empty">${c(this.hass,"finish.none")}</div>`}
    </div>`}_pace(e){let i=Ea(e.finish?.minutes,e.average?.hours);if(!i)return m;let t=C(this.hass);return d`<div class="finish-pace">${N(this.hass,`finish.pace_${i.unit}`,i.n,{n:w(i.n,t,Number.isInteger(i.n)?0:1)})}</div>`}_poster(e,i,t){let n=W(e),r=(i.trim()[0]??"?").toUpperCase();return d`<div class="poster ${t}" aria-hidden="true">
      <span>${r}</span>
      ${n?d`<img
            src=${n}
            alt=""
            loading="lazy"
            referrerpolicy="no-referrer"
            @error=${p=>p.target.style.display="none"}
          />`:m}
    </div>`}_pickedShow(e){if(!this._selected)return;let i=e.catchup?.shows.find(n=>te(n)===this._selected&&n.next),t=e.next.kind==="item"?te(e.next.item):void 0;if(!i||!this._cfg.show_next_up||te(i)===t){this._selected=void 0;return}return i}_selectShow(e,i){if(!e.next)return;let t=te(e);this._selected=t===i||this._selected===t?void 0:t,this._clearAction(),this.requestUpdate(),this._selected&&this.updateComplete.then(()=>{this.renderRoot.querySelector(".panel.next")?.scrollIntoView?.({block:"nearest",behavior:"smooth"})})}_clearAction(){window.clearTimeout(this._actionTimer),this._actionState="idle",this._actionError="",this._actionTarget=""}_next(e,i){let t=this._pickedShow(e),n=t?{kind:"item",item:t.next}:e.next;if(n.kind==="hidden")return m;if(n.kind==="empty")return d`<div class="panel next">
        <div class="label">${c(this.hass,"next.title")}</div>
        <div class="empty">${c(this.hass,"empty.nothing_up_next")}</div>
      </div>`;let r=n.item,p=C(this.hass),h=[r.season!==void 0&&r.number!==void 0?`S${r.season} E${r.number}`:"",r.episodeName].filter(Boolean).join(" \xB7 "),l=r.airedEpisodes,u=l!==void 0&&r.remaining!==void 0?Math.max(0,l-r.remaining):void 0,k=l&&u!==void 0?Math.min(100,u/l*100):void 0,v=i&&this._cfg.show_backdrops?W(r.posterUrl):void 0;return d`<div class="panel next ${i?"with-poster":""} ${v?"has-backdrop":""}">
      ${v?d`<div class="backdrop" aria-hidden="true" style=${G({backgroundImage:`url("${v}")`})}></div>`:m}
      ${i?this._poster(r.posterUrl,r.title,"lg"):m}
      <div class="next-body">
        <div class="next-head">
          <span class="label">${c(this.hass,"next.title")}</span>
          ${r.isAnime?d`<span class="badge">${c(this.hass,"badge.anime")}</span>`:m} ${this._badge(r)}
        </div>
        <div class="next-main">
          <div>
            <div class="next-title">
              <span>${r.title}</span>
              ${r.year?d`<span class="year">${r.year}</span>`:m}
            </div>
            ${h?d`<div class="next-ep">${h}</div>`:m}
          </div>
          ${this._actionButton(r)}
        </div>
        ${k!==void 0?d`<div class="progress" role="img" aria-label="${u} / ${l}"><span style="width:${_e(k)}%"></span></div>
              <div class="next-foot">
                <span>${c(this.hass,"next.progress",{watched:w(u,p),aired:w(l,p)})}</span>
                ${r.remaining!==void 0?d`<span>${c(this.hass,"next.remaining",{n:w(r.remaining,p)})}</span>`:m}
              </div>`:m}
      </div>
    </div>`}_badge(e){return e.aired?e.premiere?d`<span class="badge accent">${c(this.hass,"badge.premiere")}</span>`:e.finale?d`<span class="badge warn">${c(this.hass,"badge.finale")}</span>`:e.midFinale?d`<span class="badge warn">${c(this.hass,"badge.mid_finale")}</span>`:m:d`<span class="badge">${c(this.hass,"badge.not_aired")}</span>`}_canMarkWatched(e){return this._cfg.show_actions&&!!this.hass.services?.[we]?.mark_episode_watched&&e.aired&&e.season!==void 0&&e.number!==void 0&&(e.tmdbId!==void 0||!!e.refractId)}_actionButton(e){if(!this._canMarkWatched(e))return m;let i=this._actionState,t={idle:"mdi:check",confirm:"mdi:help-circle-outline",busy:"mdi:loading",done:"mdi:check-circle",error:"mdi:alert-circle-outline"}[i],n={idle:"next.mark",confirm:"next.confirm",busy:"next.busy",done:"next.done",error:"next.error"}[i];return d`<button class="action" data-state=${i} title=${this._actionError} @click=${()=>this._markWatched(e)}>
      <ha-icon icon=${t}></ha-icon>${c(this.hass,n)}
    </button>`}_resetActionLater(e){window.clearTimeout(this._actionTimer),this._actionTimer=window.setTimeout(()=>{this._actionState="idle",this._actionError=""},e)}async _configEntryId(){if(this._cfg.config_entry_id)return this._cfg.config_entry_id;let e=this._discovery().entities.next_up??this._cfg.entity;if(e)try{return(await this.hass.callWS({type:"config/entity_registry/get",entity_id:e}))?.config_entry_id}catch{return}}async _markWatched(e){if(this._actionState==="busy")return;let i=`${te(e)}:${e.season}:${e.number}`;if(this._cfg.confirm_actions&&(this._actionState!=="confirm"||this._actionTarget!==i)){this._actionTarget=i,this._actionState="confirm",this._resetActionLater(3e3);return}window.clearTimeout(this._actionTimer),this._actionState="busy";try{let t={season:e.season,number:e.number};e.tmdbId!==void 0?t.tmdb_id=e.tmdbId:t.refract_id=e.refractId;let n=await this._configEntryId();n&&(t.config_entry_id=n),await this.hass.callService(we,"mark_episode_watched",t),this._actionState="done",this._resetActionLater(2500)}catch(t){this._actionError=t instanceof Error?t.message:String(t),this._actionState="error",this._resetActionLater(4e3)}}_catchup(e,i){let t=e.catchup;if(!t)return m;let n=C(this.hass),r=this._cfg.queue_length,p=t.shows.length>r,o=this._catchupExpanded?t.shows:t.shows.slice(0,r),h=Math.max(1,...t.shows.map(k=>k.remaining)),l=e.next.kind==="item"?te(e.next.item):void 0,u=t.minutes!==void 0&&t.total>0?`, ${c(this.hass,"catchup.about",{time:je(t.minutes,this._cfg.duration_format,n)})}`:"";return d`<div class="panel catchup">
      <div class="panel-head">
        <span class="label">${c(this.hass,"catchup.title")}</span>
      </div>
      ${t.total>0?d`<div class="catch-line">
            <span class="metric">${w(t.total,n)}</span>
            <span class="muted">${c(this.hass,"catchup.waiting")}${u}</span>
          </div>`:d`<div class="empty">${c(this.hass,"catchup.none")}</div>`}
      ${o.map(k=>this._catchupRow(k,h,i,n,l))}
      ${p?d`<button class="link" @click=${()=>this._catchupExpanded=!this._catchupExpanded}>
            ${this._catchupExpanded?c(this.hass,"catchup.show_less"):c(this.hass,"catchup.show_all",{n:w(t.shows.length,n)})}
          </button>`:m}
    </div>`}_catchupRow(e,i,t,n,r){let p=te(e),o=e.aired!==void 0&&e.aired>0&&e.aired>=e.remaining,h=o?Math.round((e.aired-e.remaining)/e.aired*1e3)/10:Math.round(e.remaining/i*1e3)/10,l=o?c(this.hass,"next.progress",{watched:w(e.aired-e.remaining,n),aired:w(e.aired,n)}):String(e.remaining),u=this._cfg.show_next_up&&!!e.next&&(p!==r||this._selected!==void 0),k=u&&this._selected===p,v=d`${t?this._poster(e.posterUrl,e.title,"sm"):m}
      <span class="c-name" title=${e.title}>${e.title}</span>
      <div class="progress" role="img" aria-label=${l} title=${l}><span style=${G({width:`${_e(h)}%`})}></span></div>
      <b class="c-count">${w(e.remaining,n)}</b>`;return u?d`<div
      class="c-row pickable ${k?"selected":""}"
      role="button"
      tabindex="0"
      aria-pressed=${k?"true":"false"}
      title=${c(this.hass,"catchup.pick",{title:e.title})}
      @click=${()=>this._selectShow(e,r)}
      @keydown=${z=>{(z.key==="Enter"||z.key===" ")&&(z.preventDefault(),this._selectShow(e,r))}}
    >
      ${v}
    </div>`:d`<div class="c-row">${v}</div>`}_togglePick(e){this._openPicks=this._openPicks.includes(e)?this._openPicks.filter(i=>i!==e):[...this._openPicks,e]}_topPicks(e){let i=e.topPicks;if(!i)return m;let t=C(this.hass),r=(this._only||tt(this._config)==="custom"?this._cfg.top_picks_items:[...be]).filter((_,D,M)=>be.includes(_)&&M.indexOf(_)===D).map(_=>({kind:_,picks:i.picks[_]??[]})).filter(_=>_.picks.length>0);r.some(_=>_.kind==="country")&&vt();let p=_=>`${w(_,t,_<10?1:0)}\xA0h`,o=_=>_.split(/\s+/).map(D=>D[0]).filter(Boolean).slice(0,2).join("").toUpperCase(),h=_=>{try{return _.code&&kt(t,_.code)||_.name}catch{return _.name}},l=(_,D)=>_==="country"?h(D):D.name,u=_=>N(this.hass,"picks.sub",_.titles,{n:w(_.titles,t),time:p(_.hours)}),k=(_,D)=>{if(_==="country"){let M=Ze(D.code);return M?d`<span class="flag">${M}</span>`:d`<ha-icon icon="mdi:earth"></ha-icon>`}return _==="decade"?d`<ha-icon icon="mdi:calendar-range"></ha-icon>`:_==="genre"?d`<ha-icon icon="mdi:drama-masks"></ha-icon>`:W(D.photoUrl)?d`<img src=${W(D.photoUrl)} alt="" loading="lazy" referrerpolicy="no-referrer" />`:d`<span class="initials">${o(D.name)}</span>`},v=(_,D)=>{let M=D[0],P=D.slice(1,3),F=P.length>0&&this._openPicks.includes(_),B=c(this.hass,`picks.${_}`),X=P.length?d`<ha-icon class="pick-chevron" icon=${F?"mdi:chevron-up":"mdi:chevron-down"}></ha-icon>`:m,Y=d`<span class="pick-avatar ${_}">${k(_,M)}</span>
        <span class="pick-text">
          <span class="pick-label">${B}${X}</span>
          <b class="pick-name">${l(_,M)}</b>
          <span class="pick-sub">${u(M)}</span>
        </span>`,U=`${B}: ${l(_,M)} \xB7 ${u(M)}`;return d`<div class="pick-cell">
        ${P.length?d`<button
              class="pick"
              type="button"
              title=${U}
              aria-expanded=${F?"true":"false"}
              aria-label="${U}. ${c(this.hass,F?"picks.less":"picks.more")}"
              @click=${()=>this._togglePick(_)}
            >
              ${Y}
            </button>`:d`<div class="pick" title=${U}>${Y}</div>`}
        ${F?d`<ol class="pick-runners">
              ${P.map((j,H)=>d`<li>
                  <span class="pick-rank">${H+2}</span>
                  <span class="pick-avatar small ${_}">${k(_,j)}</span>
                  <span class="pick-text">
                    <b class="pick-name">${l(_,j)}</b>
                    <span class="pick-sub">${u(j)}</span>
                  </span>
                </li>`)}
            </ol>`:m}
      </div>`},z=Math.max(0,i.total-i.pending),E=i.total>0?Math.round(z/i.total*100):0;return d`<div class="panel picks">
      <div class="panel-head">
        <span class="label">${c(this.hass,"picks.title")}</span>
        ${i.pending>0?d`<span class="badge">${c(this.hass,"picks.building")}</span>`:m}
      </div>
      ${r.length?d`<div class="picks-grid">${r.map(({kind:_,picks:D})=>v(_,D))}</div>`:d`<div class="empty">${c(this.hass,i.pending>0?"picks.waiting":"picks.none")}</div>`}
      ${i.pending>0&&i.total>0?d`<div
            class="picks-progress"
            role="progressbar"
            aria-label=${c(this.hass,"picks.progress_label")}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow=${E}
          >
            <span style=${G({width:`${_e(E)}%`})}></span>
          </div>`:m}
      ${i.total>0?d`<div class="picks-foot">
            ${i.pending>0?c(this.hass,"picks.progress",{n:w(z,t),total:w(i.total,t)}):c(this.hass,"picks.based_on",{n:w(i.titles,t),total:w(i.total,t)})}
            ·
            <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer">TMDB</a>
          </div>`:m}
    </div>`}_yearHeatmap(e){let i=e.wrap;if(!i)return m;let t=C(this.hass),n=864e5,r;try{let g=this.hass?.config?.time_zone;r=new Date().toLocaleDateString("sv-SE",g?{timeZone:g}:void 0)}catch{r=new Date().toISOString().slice(0,10)}let p=g=>new Date(g).toISOString().slice(0,10),o=Date.parse(`${r}T00:00:00Z`),h=o-364*n,u=h-(g=>(new Date(g).getUTCDay()+6)%7)(h)*n,k=Math.floor((o-u)/(7*n))+1,v=new Map;for(let g of i.months)g.days.forEach(($,x)=>v.set(`${g.month}-${String(x+1).padStart(2,"0")}`,$));let z=[],E=0,_=0,D=0,M=0;for(let g=0;g<k;g++)for(let $=0;$<7;$++){let x=u+(g*7+$)*n,b=p(x),q=x>o,Q=x>=h&&!q,me=Q?v.get(b)??0:0;z.push({date:b,n:me,future:q,inWindow:Q}),Q&&(E+=me,me>0?(_+=1,D+=1,M=Math.max(M,D)):D=0)}let P=Math.max(1,...z.map(g=>g.n)),F=g=>g===0?0:Math.min(4,Math.ceil(g/P*4)),B=g=>V(t,{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(`${g}T00:00:00Z`)),X=g=>V(t,{month:"short",timeZone:"UTC"}).format(new Date(`${g}T00:00:00Z`)),Y=g=>V(t,{weekday:"narrow",timeZone:"UTC"}).format(new Date(Date.UTC(2024,0,1+g))),U=[],j="";for(let g=0;g<k;g++){let $=z[g*7].date,x=$.slice(0,7);x!==j&&(j=x,U.push({week:g,text:X($)}))}U.length>1&&U[1].week-U[0].week<4&&U.shift();let H=d`<div class="panel-head"><span class="label">${c(this.hass,"heatmap.title")}</span></div>`;if(E===0)return d`<div class="panel heatmap">${H}<div class="empty">${c(this.hass,"heatmap.none")}</div></div>`;let ae=`repeat(${k}, minmax(0, 1fr))`;return d`<div class="panel heatmap">
      ${H}
      <div class="hm-layout">
        <div class="hm-rows" aria-hidden="true">${[0,1,2,3,4,5,6].map(g=>d`<span>${g%2===0?Y(g):""}</span>`)}</div>
        <div class="hm-main hm-scroll">
          <div class="hm-inner" style=${G({minWidth:`${k*12}px`})}>
          <div class="hm-months" aria-hidden="true" style=${G({gridTemplateColumns:ae})}>
            ${U.map(g=>d`<span style=${G({gridColumn:`${g.week+1}`,gridRow:"1"})}>${g.text}</span>`)}
          </div>
          <div class="hm-grid" role="img" aria-label=${c(this.hass,"heatmap.title")} style=${G({gridTemplateColumns:ae})}>
            ${z.map(g=>g.future?d`<span class="hm future"></span>`:d`<span class="hm l${F(g.n)} ${g.inWindow?"":"outside"}" title=${g.inWindow?c(this.hass,"wrap.day",{day:B(g.date),n:w(g.n,t)}):""}></span>`)}
          </div>
          </div>
        </div>
      </div>
      <div class="hm-legend" aria-hidden="true">
        <span>${c(this.hass,"heatmap.less")}</span>${[0,1,2,3,4].map(g=>d`<span class="hm l${g}"></span>`)}<span>${c(this.hass,"heatmap.more")}</span>
      </div>
      <div class="wrap-tiles">
        <div class="tile"><div class="value">${w(E,t)}</div><div class="muted">${c(this.hass,"heatmap.items")}</div></div>
        <div class="tile"><div class="value">${w(_,t)}</div><div class="muted">${c(this.hass,"wrap.active")}</div></div>
        <div class="tile"><div class="value">${w(M,t)} <span class="muted">${N(this.hass,"unit.day",M)}</span></div><div class="muted">${c(this.hass,"wrap.streak")}</div></div>
      </div>
    </div>`}_wrapGames(e){if(!e)return m;let i=C(this.hass),t=n=>w(n/60,i,n<600?1:0);return d`<div class="wrap-section">${c(this.hass,"wrap.games")}</div>
      <div class="wrap-tiles two">
        <div class="tile"><div class="value">${t(e.minutes)}</div><div class="muted">${c(this.hass,"wrap.play_hours")}</div></div>
        <div class="tile"><div class="value">${w(e.games,i)}</div><div class="muted">${c(this.hass,"wrap.games_played")}</div></div>
      </div>
      ${e.top.length?d`<div class="wrap-top">
            ${e.top.map(n=>d`<div class="wrap-top-row slim">
                <span class="wrap-noposter"><ha-icon icon="mdi:gamepad-variant"></ha-icon></span>
                <span class="pick-text">
                  <b class="pick-name">${n.title}</b>
                  <span class="pick-sub">${c(this.hass,"wrap.hours_short",{n:t(n.minutes)})}</span>
                </span>
              </div>`)}
          </div>`:m}`}_wrapBinge(e,i){if(!e)return m;let t=C(this.hass);return d`<div class="wrap-section">${c(this.hass,"wrap.binge")}</div>
      <div class="wrap-top">
        <div class="wrap-top-row slim">
          <span class="wrap-noposter"><ha-icon icon="mdi:fire"></ha-icon></span>
          <span class="pick-text">
            <b class="pick-name">${e.title}</b>
            <span class="pick-sub">${N(this.hass,"wrap.episodes_n",e.count,{n:w(e.count,t)})} · ${i(e.day)}</span>
          </span>
        </div>
      </div>`}_monthlyWrap(e){let i=e.wrap;if(!i)return m;if(this._wrapView==="year"&&this._canShowYear(i.years))return this._yearWrap(e,i.years);let t=C(this.hass),n=i.months,r=$=>d`<div class="panel-head"><span class="label">${c(this.hass,"wrap.title")}</span>${$}</div>`;if(n.length===0)return d`<div class="panel wrap">${r(m)}<div class="empty">${c(this.hass,"wrap.none")}</div></div>`;let p=Math.max(0,this._wrapMonth?n.findIndex($=>$.month===this._wrapMonth):0),o=n[p],[h,l]=o.month.split("-").map(Number),u=($,x,b=1)=>new Date(Date.UTC($,x-1,b)),k=($,x)=>{let b=V(t,{month:"long",year:"numeric",timeZone:"UTC"}).format(u($,x));return b.charAt(0).toLocaleUpperCase(t)+b.slice(1)},v=$=>{let[x,b,q]=$.split("-").map(Number);return V(t,{day:"numeric",month:"short",timeZone:"UTC"}).format(u(x,b,q))},z=$=>$/60,E=$=>w($,t,$<10?1:0),_=o.days.length,D=!!o.partial,M=D?Math.max(1,Math.min(_,o.elapsedDays??_)):_,P=D?c(this.hass,"wrap.day_of",{day:w(M,t),total:w(_,t)}):"",F=$=>{this._wrapMonth=n[Math.max(0,Math.min(n.length-1,$))].month},B=n[p+1],X=l===1?`${h-1}-12`:`${h}-${String(l-1).padStart(2,"0")}`,Y=!D&&B&&B.month===X&&B.minutes>0?B:void 0,U;if(Y){let $=Math.round((o.minutes-Y.minutes)/Y.minutes*100);U=`${$>0?"+":$<0?"\u2212":""}${w(Math.abs($),t)}%`}let j=($,x)=>x>0?Math.round($/x*100):0,H;if(this._wrapTab==="overview"){let $=z(o.minutes);H=d`<div class="wrap-hero">
          <span class="wrap-hours">${E($)}</span>
          <span class="wrap-unit">${c(this.hass,"wrap.hours")}</span>
          ${U?d`<span class="badge accent">${c(this.hass,"wrap.vs",{change:U,month:k(...B.month.split("-").map(Number))})}</span>`:m}
        </div>
        <div class="wrap-tiles">
          ${[["wrap.episodes",o.episodes],["wrap.movies",o.movieTitles],["wrap.shows",o.showTitles],["wrap.anime",o.animeTitles]].map(([x,b])=>d`<div class="tile"><div class="value">${w(b,t)}</div><div class="muted">${c(this.hass,x)}</div></div>`)}
        </div>
        ${this._cfg.wrap_style!=="tabs"?d`<div class="wrap-tiles">
              <div class="tile"><div class="value">${w(o.items/M,t,1)}</div><div class="muted">${c(this.hass,"wrap.items_day")}</div></div>
              <div class="tile"><div class="value">${w(o.weekendShare,t)}%</div><div class="muted">${c(this.hass,"wrap.weekend")}</div></div>
              <div class="tile"><div class="value">${w(o.bestStreak,t)} <span class="muted">${N(this.hass,"unit.day",o.bestStreak)}</span></div><div class="muted">${c(this.hass,"wrap.streak")}</div></div>
            </div>`:m}
        ${o.estimated?d`<div class="picks-foot">${c(this.hass,"wrap.estimated")}</div>`:m}
        ${this._wrapGames(o.games)}`}else if(this._wrapTab==="tastes"){let $=[{key:"wrap.shows",n:o.showTitles,color:"var(--c-shows)"},{key:"wrap.anime",n:o.animeTitles,color:"var(--c-anime)"},{key:"wrap.movies",n:o.movieTitles,color:"var(--c-movies)"}].filter(b=>b.n>0),x=Math.max(1,...o.genres.map(b=>b.titles));H=d`<div class="wrap-section">${c(this.hass,"wrap.split")}</div>
        <div
          class="wrap-split"
          style=${Ne($.map(b=>({value:b.n,color:b.color})))}
          role="img"
          aria-label=${$.map(b=>`${c(this.hass,b.key)} ${j(b.n,o.titles)}%`).join(", ")}
        ></div>
        <div class="legend-row">
          ${$.map(b=>d`<span><span class="swatch" style=${G({background:b.color})}></span>${c(this.hass,b.key)} · ${w(j(b.n,o.titles),t)}%</span>`)}
        </div>
        <div class="wrap-section">${c(this.hass,"wrap.genres")}</div>
        ${o.genres.length?d`<div class="wrap-genres">
              ${o.genres.map(b=>d`<div class="wrap-genre">
                  <span class="wrap-genre-name">${b.name}</span>
                  <span class="wrap-genre-bar"><span style=${G({width:`${_e(Math.round(b.titles/x*100))}%`})}></span></span>
                  <b>${w(b.titles,t)}</b>
                </div>`)}
            </div>`:d`<div class="empty">${c(this.hass,"wrap.genres_none")}</div>`}
        <div class="wrap-section">${c(this.hass,"wrap.discovery")}</div>
        <div class="wrap-tiles two">
          <div class="tile"><div class="value">${w(j(o.firstWatch,o.items),t)}%</div><div class="muted">${c(this.hass,"wrap.first_watch")} · ${c(this.hass,"wrap.new",{n:w(o.firstWatch,t)})}</div></div>
          <div class="tile"><div class="value">${w(j(o.rewatch,o.items),t)}%</div><div class="muted">${c(this.hass,"wrap.rewatch")} · ${c(this.hass,"wrap.revisited",{n:w(o.rewatch,t)})}</div></div>
        </div>`}else if(this._wrapTab==="patterns"){let $=Math.max(1,...o.days),x=b=>w(b/M,t,1);H=d`<div class="wrap-tiles two">
          <div class="tile"><div class="value">${x(o.items)}</div><div class="muted">${c(this.hass,"wrap.items_day")}</div></div>
          <div class="tile"><div class="value">${x(z(o.minutes))}</div><div class="muted">${c(this.hass,"wrap.hours_day")}</div></div>
        </div>
        <div class="wrap-section">${c(this.hass,"wrap.daily")}</div>
        <div class="wrap-days" role="img" aria-label=${c(this.hass,"wrap.daily")}>
          ${o.days.map((b,q)=>{let Q=`${o.month}-${String(q+1).padStart(2,"0")}`;return d`<span
              class="wrap-day ${b===0?"empty":""} ${q>=M?"future":""} ${Q===o.busiest.day&&b>0?"peak":""}"
              style=${G({height:b===0?"3px":`${Math.max(8,Math.round(b/$*100))}%`})}
              title=${q>=M?"":c(this.hass,"wrap.day",{day:v(Q),n:w(b,t)})}
            ></span>`})}
        </div>
        <div class="wrap-axis"><span>1</span><span>${w(_,t)}</span></div>
        ${o.busiest.count>0?d`<div class="picks-foot">${N(this.hass,"wrap.busiest",o.busiest.count,{day:v(o.busiest.day),n:w(o.busiest.count,t)})}</div>`:m}
        <div class="wrap-tiles">
          <div class="tile"><div class="value">${w(o.weekendShare,t)}%</div><div class="muted">${c(this.hass,"wrap.weekend")}</div></div>
          <div class="tile"><div class="value">${w(o.bestStreak,t)} <span class="muted">${N(this.hass,"unit.day",o.bestStreak)}</span></div><div class="muted">${c(this.hass,"wrap.streak")}</div></div>
          <div class="tile"><div class="value">${c(this.hass,"wrap.active_value",{n:w(o.activeDays,t),total:w(M,t)})}</div><div class="muted">${c(this.hass,"wrap.active")}</div></div>
        </div>`}else{let $=b=>Ze(b)??"",x=(b,q)=>{try{return b&&kt(t,b)||q}catch{return q}};o.firsts?.some(b=>Ze(b.code))&&vt(),H=d`<div class="wrap-section">${c(this.hass,"wrap.most_watched")}</div>
        <div class="wrap-top">
          ${o.top.map(b=>d`<div class="wrap-top-row">
              ${W(b.poster)?d`<img src=${W(b.poster)} alt="" loading="lazy" referrerpolicy="no-referrer" />`:d`<span class="wrap-noposter"><ha-icon icon=${b.kind==="movie"?"mdi:movie-open":"mdi:television-play"}></ha-icon></span>`}
              <span class="pick-text">
                <b class="pick-name">${b.title}</b>
                <span class="pick-sub">${b.kind==="movie"?b.count>1?c(this.hass,"wrap.plays",{n:w(b.count,t)}):c(this.hass,"wrap.movie_once"):N(this.hass,"wrap.episodes_n",b.count,{n:w(b.count,t)})}</span>
              </span>
            </div>`)}
        </div>
        ${this._wrapBinge(o.binge,v)}
        <div class="wrap-section">${c(this.hass,"wrap.firsts")}</div>
        ${o.firsts===void 0?d`<div class="empty">${c(this.hass,"wrap.firsts_waiting")}</div>`:o.firsts.length?d`<div class="wrap-top">
                ${o.firsts.map(b=>d`<div class="wrap-top-row">
                    <span class="pick-avatar small country"><span class="flag">${$(b.code)}</span></span>
                    <span class="pick-text">
                      <span class="pick-label">${c(this.hass,"wrap.first_from",{country:x(b.code,b.name)})}</span>
                      <b class="pick-name">${b.title}</b>
                    </span>
                  </div>`)}
              </div>`:d`<div class="empty">${c(this.hass,"wrap.firsts_none")}</div>`}`}let ae=this._wrapNav({olderLabel:c(this.hass,"wrap.older"),newerLabel:c(this.hass,"wrap.newer"),canOlder:p<n.length-1,canNewer:p>0,older:()=>F(p+1),newer:()=>F(p-1),years:i.years}),g;if(this._wrapTab==="overview")g=N(this.hass,"wrap.items",o.items,{n:w(o.items,t)})+(D?` \xB7 ${P}`:"");else if(this._wrapTab==="tastes")g=o.items?c(this.hass,"wrap.insight_new",{pct:w(j(o.firstWatch,o.items),t)}):void 0;else if(this._wrapTab==="patterns"){let $=new Array(7).fill(0);o.days.forEach((q,Q)=>$[new Date(Date.UTC(h,l-1,Q+1)).getUTCDay()]+=q);let x=$.indexOf(Math.max(...$)),b=V(t,{weekday:"long",timeZone:"UTC"}).format(new Date(Date.UTC(2024,0,7+x)));g=o.items?c(this.hass,"wrap.insight_weekday",{weekday:b}):void 0}else o.top[0]&&(g=c(this.hass,"wrap.insight_top",{title:o.top[0].title}));return this._wrapFrame(e,{nav:ae,partial:D,body:H,insight:g,heading:k(h,l),sub:N(this.hass,"wrap.items",o.items,{n:w(o.items,t)})+(D?` \xB7 ${P}`:""),titleKey:D&&this._wrapTab==="overview"?"wrap.page.overview_partial":`wrap.page.${this._wrapTab}`,headerKey:"wrap.title",backdrop:o.top[0]?.poster})}_yearWrap(e,i){let t=C(this.hass),n=this._wrapYear!==void 0?i.findIndex(g=>g.year===this._wrapYear):-1,r=n>=0?n:Math.min(this._defaultYear(i),i.length-1),p=i[r],o=g=>g.charAt(0).toLocaleUpperCase(t)+g.slice(1),h=(g,$)=>o(V(t,{month:$,timeZone:"UTC"}).format(new Date(Date.UTC(2024,g-1,1)))),l=g=>{let[$,x,b]=g.split("-").map(Number);return V(t,{day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(Date.UTC($,x-1,b)))},u=g=>g/60,k=g=>w(g,t,g<10?1:0),v=(g,$)=>$>0?Math.round(g/$*100):0,E=p.year%4===0&&p.year%100!==0||p.year%400===0?366:365,_=!!p.partial,D=_?Math.max(1,Math.min(E,p.elapsedDays??E)):E,M=_?new Date(Date.UTC(p.year,0,D)).getUTCMonth():11,P=_?c(this.hass,"wrap.day_of",{day:w(D,t),total:w(E,t)}):"",F=g=>{this._wrapYear=i[Math.max(0,Math.min(i.length-1,g))].year},B=i[r+1],X=!_&&B&&B.year===p.year-1&&B.minutes>0?B:void 0,Y;if(X){let g=Math.round((p.minutes-X.minutes)/X.minutes*100);Y=`${g>0?"+":g<0?"\u2212":""}${w(Math.abs(g),t)}%`}let U=d`<div class="tile"><div class="value">${w(p.bestStreak,t)} <span class="muted">${N(this.hass,"unit.day",p.bestStreak)}</span></div><div class="muted">${c(this.hass,"wrap.streak")}</div></div>`,j;if(this._wrapTab==="overview")j=d`<div class="wrap-hero">
          <span class="wrap-hours">${k(u(p.minutes))}</span>
          <span class="wrap-unit">${c(this.hass,"wrap.hours")}</span>
          ${Y?d`<span class="badge accent">${c(this.hass,"wrap.vs",{change:Y,month:String(X.year)})}</span>`:m}
        </div>
        <div class="wrap-tiles">
          ${[["wrap.episodes",p.episodes],["wrap.movies",p.movieTitles],["wrap.shows",p.showTitles],["wrap.anime",p.animeTitles]].map(([g,$])=>d`<div class="tile"><div class="value">${w($,t)}</div><div class="muted">${c(this.hass,g)}</div></div>`)}
        </div>
        ${this._cfg.wrap_style!=="tabs"?d`<div class="wrap-tiles">
              <div class="tile"><div class="value">${w(p.items/D,t,1)}</div><div class="muted">${c(this.hass,"wrap.items_day")}</div></div>
              <div class="tile"><div class="value">${w(p.weekendShare,t)}%</div><div class="muted">${c(this.hass,"wrap.weekend")}</div></div>
              ${U}
            </div>`:m}
        ${p.estimated?d`<div class="picks-foot">${c(this.hass,"wrap.estimated")}</div>`:m}
        ${this._wrapGames(p.games)}`;else if(this._wrapTab==="tastes"){let g=[{key:"wrap.shows",n:p.showTitles,color:"var(--c-shows)"},{key:"wrap.anime",n:p.animeTitles,color:"var(--c-anime)"},{key:"wrap.movies",n:p.movieTitles,color:"var(--c-movies)"}].filter(x=>x.n>0),$=Math.max(1,...p.genres.map(x=>x.titles));j=d`<div class="wrap-section">${c(this.hass,"wrap.split")}</div>
        <div
          class="wrap-split"
          style=${Ne(g.map(x=>({value:x.n,color:x.color})))}
          role="img"
          aria-label=${g.map(x=>`${c(this.hass,x.key)} ${v(x.n,p.titles)}%`).join(", ")}
        ></div>
        <div class="legend-row">
          ${g.map(x=>d`<span><span class="swatch" style=${G({background:x.color})}></span>${c(this.hass,x.key)} · ${w(v(x.n,p.titles),t)}%</span>`)}
        </div>
        <div class="wrap-section">${c(this.hass,"wrap.genres")}</div>
        ${p.genres.length?d`<div class="wrap-genres">
              ${p.genres.map(x=>d`<div class="wrap-genre">
                  <span class="wrap-genre-name">${x.name}</span>
                  <span class="wrap-genre-bar"><span style=${G({width:`${_e(Math.round(x.titles/$*100))}%`})}></span></span>
                  <b>${w(x.titles,t)}</b>
                </div>`)}
            </div>`:d`<div class="empty">${c(this.hass,"wrap.genres_none")}</div>`}
        <div class="wrap-section">${c(this.hass,"wrap.discovery")}</div>
        <div class="wrap-tiles two">
          <div class="tile"><div class="value">${w(v(p.firstWatch,p.items),t)}%</div><div class="muted">${c(this.hass,"wrap.first_watch")} · ${c(this.hass,"wrap.new",{n:w(p.firstWatch,t)})}</div></div>
          <div class="tile"><div class="value">${w(v(p.rewatch,p.items),t)}%</div><div class="muted">${c(this.hass,"wrap.rewatch")} · ${c(this.hass,"wrap.revisited",{n:w(p.rewatch,t)})}</div></div>
        </div>`}else if(this._wrapTab==="patterns"){let g=Math.max(1,...p.months),$=x=>w(x/D,t,1);j=d`<div class="wrap-tiles two">
          <div class="tile"><div class="value">${$(p.items)}</div><div class="muted">${c(this.hass,"wrap.items_day")}</div></div>
          <div class="tile"><div class="value">${$(u(p.minutes))}</div><div class="muted">${c(this.hass,"wrap.hours_day")}</div></div>
        </div>
        <div class="wrap-section">${c(this.hass,"wrap.year.monthly")}</div>
        <div class="wrap-days wrap-months" role="img" aria-label=${c(this.hass,"wrap.year.monthly")}>
          ${p.months.map((x,b)=>d`<span
              class="wrap-day ${x===0?"empty":""} ${b>M?"future":""} ${b+1===p.busiestMonth.month&&x>0?"peak":""}"
              style=${G({height:x===0?"3px":`${Math.max(8,Math.round(x/g*100))}%`})}
              title=${b>M?"":c(this.hass,"wrap.day",{day:h(b+1,"long"),n:w(x,t)})}
            ></span>`)}
        </div>
        <div class="wrap-axis"><span>${h(1,"short")}</span><span>${h(12,"short")}</span></div>
        ${p.busiestMonth.count>0?d`<div class="picks-foot">${c(this.hass,"wrap.year.busiest_month",{month:h(p.busiestMonth.month,"long"),n:w(p.busiestMonth.count,t)})}</div>`:m}
        ${p.busiestDay.count>0?d`<div class="picks-foot">${N(this.hass,"wrap.busiest",p.busiestDay.count,{day:l(p.busiestDay.day),n:w(p.busiestDay.count,t)})}</div>`:m}
        <div class="wrap-tiles">
          <div class="tile"><div class="value">${w(p.weekendShare,t)}%</div><div class="muted">${c(this.hass,"wrap.weekend")}</div></div>
          ${U}
          <div class="tile"><div class="value">${c(this.hass,"wrap.active_value",{n:w(p.activeDays,t),total:w(D,t)})}</div><div class="muted">${c(this.hass,"wrap.active")}</div></div>
        </div>`}else j=d`<div class="wrap-section">${c(this.hass,"wrap.most_watched")}</div>
        <div class="wrap-top">
          ${p.top.map(g=>d`<div class="wrap-top-row">
              ${W(g.poster)?d`<img src=${W(g.poster)} alt="" loading="lazy" referrerpolicy="no-referrer" />`:d`<span class="wrap-noposter"><ha-icon icon=${g.kind==="movie"?"mdi:movie-open":"mdi:television-play"}></ha-icon></span>`}
              <span class="pick-text">
                <b class="pick-name">${g.title}</b>
                <span class="pick-sub">${g.kind==="movie"?g.count>1?c(this.hass,"wrap.plays",{n:w(g.count,t)}):c(this.hass,"wrap.movie_once"):N(this.hass,"wrap.episodes_n",g.count,{n:w(g.count,t)})}</span>
              </span>
            </div>`)}
        </div>
        ${this._wrapBinge(p.binge,l)}`;let H;this._wrapTab==="overview"?H=N(this.hass,"wrap.items",p.items,{n:w(p.items,t)})+(_?` \xB7 ${P}`:""):this._wrapTab==="tastes"?H=p.items?c(this.hass,"wrap.insight_new",{pct:w(v(p.firstWatch,p.items),t)}):void 0:this._wrapTab==="patterns"?H=p.items?c(this.hass,"wrap.year.insight_month",{month:h(p.busiestMonth.month,"long")}):void 0:p.top[0]&&(H=c(this.hass,"wrap.insight_top",{title:p.top[0].title}));let ae=this._wrapNav({olderLabel:c(this.hass,"wrap.year.older"),newerLabel:c(this.hass,"wrap.year.newer"),canOlder:r<i.length-1,canNewer:r>0,older:()=>F(r+1),newer:()=>F(r-1),years:i});return this._wrapFrame(e,{nav:ae,partial:_,body:j,insight:H,heading:String(p.year),sub:N(this.hass,"wrap.items",p.items,{n:w(p.items,t)})+(_?` \xB7 ${P}`:""),titleKey:this._wrapTab==="overview"?_?"wrap.page.year_overview_partial":"wrap.page.year_overview":this._wrapTab==="patterns"?"wrap.page.year_patterns":`wrap.page.${this._wrapTab}`,headerKey:"wrap.year.title",backdrop:p.top[0]?.poster})}_wrapNav(e){let i=this._wrapView==="year",t=e.years&&this._canShowYear(e.years)?d`<button
            type="button"
            class="wrap-view"
            @click=${()=>{this._wrapView=i?"month":"year",i||(this._wrapYear=void 0)}}
          >
            ${c(this.hass,i?"wrap.view.months":"wrap.view.year")}
          </button>`:m;return d`<span class="wrap-nav">
      ${t}
      <button type="button" class="wrap-arrow" aria-label=${e.olderLabel} ?disabled=${!e.canOlder} @click=${e.older}><ha-icon icon="mdi:chevron-left"></ha-icon></button>
      <button type="button" class="wrap-arrow" aria-label=${e.newerLabel} ?disabled=${!e.canNewer} @click=${e.newer}><ha-icon icon="mdi:chevron-right"></ha-icon></button>
    </span>`}_canShowYear(e){let i=this._cfg.wrap_year;if(i==="never"||e.length===0)return!1;if(i==="always")return!0;let t=Number(ve(new Date,this._timeZone()).slice(5,7));return t===12||t===1}_defaultYear(e){return Number(ve(new Date,this._timeZone()).slice(5,7))===1&&e[0]?.partial&&e[1]?1:0}_wrapFrame(e,i){let{nav:t,partial:n,body:r,insight:p,heading:o,sub:h,titleKey:l,headerKey:u,backdrop:k}=i,v=["overview","tastes","patterns","moments"].map(z=>d`<button
        type="button"
        role="tab"
        class="wrap-tab ${this._wrapTab===z?"active":""}"
        aria-selected=${this._wrapTab===z?"true":"false"}
        @click=${()=>this._wrapTab=z}
      >
        ${c(this.hass,`wrap.tab.${z}`)}
      </button>`);if(this._cfg.wrap_style!=="tabs"){let z=["overview","tastes","patterns","moments"],E=z.indexOf(this._wrapTab),_=M=>{this._wrapTab=z[Math.max(0,Math.min(z.length-1,E+M))]},D=M=>c(this.hass,`wrap.tab.${M}`);return d`<div
        class="panel wrap wrap-pages page-${this._wrapTab} ${n?"partial":""}"
        tabindex="0"
        role="group"
        aria-label=${c(this.hass,u)}
        @keydown=${M=>{if(M.key==="ArrowRight")_(1);else if(M.key==="ArrowLeft")_(-1);else return;M.preventDefault()}}
        @pointerdown=${M=>this._swipe={x:M.clientX,y:M.clientY}}
        @pointercancel=${()=>this._swipe=void 0}
        @pointerup=${M=>{let P=this._swipe;if(this._swipe=void 0,!P)return;let F=M.clientX-P.x;Math.abs(F)>48&&Math.abs(F)>Math.abs(M.clientY-P.y)*1.5&&(this._swipedAt=Date.now(),_(F<0?1:-1))}}
      >
        ${this._wrapTab==="moments"&&this._cfg.show_backdrops&&W(k)?d`<div class="wrap-backdrop" aria-hidden="true" style=${G({backgroundImage:`url("${W(k)}")`})}></div>`:m}
        <div class="wrap-progress">
          ${z.map((M,P)=>d`<button
              type="button"
              class="wrap-seg ${P<=E?"done":""}"
              aria-label=${D(M)}
              aria-current=${P===E?"page":"false"}
              @click=${()=>this._wrapTab=M}
            ></button>`)}
        </div>
        <div class="wrap-brand">
          <span class="wrap-brand-name"><ha-icon icon="mdi:chart-donut"></ha-icon>${e.accountMain}</span>
          ${e.accountSub?d`<span class="wrap-brand-user">@${e.accountSub}</span>`:m}
        </div>
        <div class="wrap-kicker-row"><span class="wrap-kicker">${o}${n?d` <span class="wrap-sofar">${c(this.hass,"wrap.so_far")}</span>`:m}</span>${t}</div>
        <div class="wrap-title">${c(this.hass,l)}</div>
        ${p?d`<div class="wrap-insight"><ha-icon icon="mdi:shimmer"></ha-icon><span>${p}</span></div>`:m}
        <div class="wrap-body">${r}</div>
        <button type="button" class="wrap-tap prev" tabindex="-1" aria-label=${c(this.hass,"wrap.prev_page")} ?hidden=${E===0} @click=${()=>Date.now()-this._swipedAt>400&&_(-1)}></button>
        <button type="button" class="wrap-tap next" tabindex="-1" aria-label=${c(this.hass,"wrap.next_page")} ?hidden=${E===z.length-1} @click=${()=>Date.now()-this._swipedAt>400&&_(1)}></button>
      </div>`}return d`<div class="panel wrap">
      <div class="panel-head"><span class="label">${c(this.hass,u)}</span>${t}</div>
      <div class="wrap-month">${o}${n?d` <span class="badge accent">${c(this.hass,"wrap.so_far")}</span>`:m}</div>
      <div class="muted">${h}</div>
      <div class="wrap-tabs" role="tablist">${v}</div>
      ${r}
    </div>`}_airing(e){let i=e.airing;if(!i)return m;let t=C(this.hass),n=ve(new Date,this._timeZone()),r=this._cfg.airing_length,p=i.length>r,o=this._airingExpanded?i:i.slice(0,r);return d`<div class="panel airing">
      <div class="panel-head"><span class="label">${c(this.hass,"airing.title")}</span></div>
      ${o.length?o.map(h=>{let l=h.season!==void 0&&h.number!==void 0?`S${h.season} \xB7 E${h.number}`:"",u=h.airAt?Pa(h.airAt,t,this._timeZone(),this._hour12()):void 0;return d`<div class="a-row">
              <span class="a-day ${h.date===n?"today":""}">${h.date===n?c(this.hass,"airing.today"):Qe(h.date,t,"short")}</span>
              <span class="swatch" style="background:${h.isAnime?"var(--c-anime)":"var(--c-shows)"}"></span>
              <span class="a-name"><b>${h.show}</b>${l?d` <span class="muted">${l}</span>`:m}</span>
              ${h.premiere?d`<span class="badge accent">${c(this.hass,"badge.premiere")}</span>`:h.finale?d`<span class="badge warn">${c(this.hass,"badge.finale")}</span>`:m}
              ${u?d`<span class="a-time">${u}</span>`:m}
            </div>`}):d`<div class="empty">${c(this.hass,"airing.none")}</div>`}
      ${p?d`<button class="link" @click=${()=>this._airingExpanded=!this._airingExpanded}>
            ${this._airingExpanded?c(this.hass,"airing.show_less"):c(this.hass,"airing.show_all",{n:w(i.length,t)})}
          </button>`:m}
    </div>`}_upcoming(e,i){if(!i)return m;let t=C(this.hass),n=ve(new Date,this._timeZone()),r=this._cfg.upcoming_length,p=!!this._upcomingExpanded[e],o=i.filter(v=>!(xt(n,v.date)<0)),h=p?o:o.slice(0,r),l=this._cfg.show_posters,u=e==="movies"?"mdi:movie-open-outline":"mdi:gamepad-variant-outline",k=V(t,{weekday:"short",day:"numeric",month:"short",timeZone:"UTC"});return d`<div class="panel upcoming ${e}">
      <div class="panel-head">
        <span class="label">${c(this.hass,`upcoming.${e}`)}</span>
        ${o.length?d`<span class="u-count">${c(this.hass,"upcoming.count",{n:w(o.length,t)})}</span>`:m}
      </div>
      ${h.length?d`<div class="u-list">
            ${h.map(v=>{let z=xt(n,v.date),E=z>=0&&z<=7,_=z===0?c(this.hass,"upcoming.out_today"):Ca(z,t),D=l?e==="movies"?W(v.image):et(v.image):void 0,M=[k.format(new Date(`${v.date}T00:00:00Z`)),v.kind?c(this.hass,`upcoming.${v.kind}`):""].filter(Boolean).join(" \xB7 ");return d`<div class="u-row ${E?"soon":""}">
                <div class="u-cover" aria-hidden="true">
                  <ha-icon .icon=${u}></ha-icon>
                  ${D?d`<img
                        src=${D}
                        alt=""
                        loading="lazy"
                        referrerpolicy="no-referrer"
                        @error=${P=>P.target.style.display="none"}
                      />`:m}
                </div>
                <div class="u-text">
                  <div class="u-title">${v.title}</div>
                  <div class="u-sub">${M}</div>
                </div>
                <span class="u-when">${_}</span>
              </div>`})}
          </div>`:d`<div class="empty">${c(this.hass,`upcoming.${e}_none`)}</div>`}
      ${o.length>r?d`<button class="link" @click=${()=>this._upcomingExpanded={...this._upcomingExpanded,[e]:!p}}>
            ${p?c(this.hass,"airing.show_less"):c(this.hass,"airing.show_all",{n:w(o.length,t)})}
          </button>`:m}
    </div>`}};L.styles=La,J([Be({attribute:!1})],L.prototype,"hass",2),J([ee()],L.prototype,"_config",2),J([ee()],L.prototype,"_catchupExpanded",2),J([ee()],L.prototype,"_airingExpanded",2),J([ee()],L.prototype,"_upcomingExpanded",2),J([ee()],L.prototype,"_openPicks",2),J([ee()],L.prototype,"_wrapMonth",2),J([ee()],L.prototype,"_wrapView",2),J([ee()],L.prototype,"_wrapYear",2),J([ee()],L.prototype,"_wrapTab",2),J([ee()],L.prototype,"_actionState",2),J([ee()],L.prototype,"_actionError",2),L=J([Ge(Ee)],L);var At=[{section:"hero",type:"refract-total-watch-time-card",name:"Refract: Total watch time",description:"Your total watch time, with the library, movie and episode counts and a fun comparison."},{section:"watch_time",type:"refract-watch-time-card",name:"Refract: Time spent",description:"Time spent on TV shows, movies, anime and games."},{section:"library",type:"refract-library-card",name:"Refract: Library",description:"Your library by status."},{section:"still_to_finish",type:"refract-still-to-finish-card",name:"Refract: Still to finish",description:"Time left to watch the movies and shows you haven't finished yet."},{section:"streak",type:"refract-streak-card",name:"Refract: Streak",description:"Your current and longest streak of days."},{section:"average",type:"refract-average-card",name:"Refract: Average per week",description:"Your weekly average and how it compares with the weeks before."},{section:"last_7_days",type:"refract-last-7-days-card",name:"Refract: Last 7 days",description:"Episodes and movies of the last seven days."},{section:"top_picks",type:"refract-most-watched-card",name:"Refract: Most watched",description:"Your top actor, director, writer, decade, genre and country."},{section:"monthly_wrap",type:"refract-monthly-wrap-card",name:"Refract: Monthly wrap",description:"A wrap of every completed month, as app-style pages."},{section:"year_heatmap",type:"refract-year-heatmap-card",name:"Refract: Year heatmap",description:"A calendar of the last 12 months, shaded by how much you watched each day."},{section:"next_up",type:"refract-next-up-card",name:"Refract: Next up",description:"The next episode to watch, with progress and a button to mark it watched."},{section:"catchup",type:"refract-catch-up-card",name:"Refract: Catch-up backlog",description:"Aired episodes waiting for you, by show."},{section:"airing",type:"refract-airing-card",name:"Refract: Airing this week",description:"The shows airing in the next seven days."},{section:"upcoming_movies",type:"refract-upcoming-movies-card",name:"Refract: Upcoming movies",description:"Movies on your watchlist that are coming out, with their release dates. Needs a TMDB API key."},{section:"upcoming_games",type:"refract-upcoming-games-card",name:"Refract: Upcoming games",description:"The games you plan to play that are coming out in the next year (the next ten)."}];for(let s of At){let a=s.section;class e extends L{constructor(){super(),this._only=a}static async getConfigElement(){await Ve();let t=document.createElement(Qt);return t.section=a,t}}Ge(s.type)(e)}window.customCards=window.customCards||[];window.customCards.some(s=>s.type===Ee)||window.customCards.push({type:Ee,name:c(void 0,"card.name"),description:c(void 0,"card.description"),preview:!0,documentationURL:yt});for(let s of At)window.customCards.some(a=>a.type===s.type)||window.customCards.push({type:s.type,name:s.name,description:s.description,preview:!0,documentationURL:yt});console.info(`%c REFRACT-STATS-CARD %c v${fe} `,"color:white;background:#6250d6;font-weight:500;border-radius:3px 0 0 3px","color:#6250d6;background:#eee;font-weight:500;border-radius:0 3px 3px 0");
