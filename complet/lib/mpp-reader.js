/*
 * lib/mpp-reader.js -- lecture deterministe de fichiers MS Project (.mpp),
 * cote client, sans aucune IA, sans aucun appel reseau -- ajoute a CSPS17
 * le 30/11/2026 a la demande d'Alain, pour lire un planning Gantt deja
 * oblige de passer par un export PDF.
 *
 * Deux composants tiers, inlines ici tels quels :
 *
 * 1) Decodage du conteneur OLE2 (Compound File Binary) : "cfb" par
 *    SheetJS LLC (https://github.com/SheetJS/js-cfb), licence Apache
 *    License 2.0. Texte complet de la licence :
 *    https://github.com/SheetJS/js-cfb/blob/master/LICENSE
 *
 * 2) Lecture du format .mpp (champs, dates, hierarchie des taches) :
 *    portage JavaScript, ligne a ligne, du code source de MPXJ
 *    (https://www.mpxj.org, Packwood Software / Jon Iles et
 *    collaborateurs), via le projet open source "Lettore MPP"
 *    (https://github.com/danielestop/mpp-viewer). MPXJ et ce portage
 *    sont distribues sous GNU Lesser General Public License, version
 *    2.1 ou, au choix, toute version ulterieure (LGPL-2.1-or-later).
 *    Texte complet : https://www.gnu.org/licenses/old-licenses/lgpl-2.1.html
 *    Seuls les modules de lecture des TACHES sont repris ici (pas
 *    l'interface utilisateur ni le diagramme de Gantt du projet
 *    d'origine) ; le code n'a pas ete modifie, seulement reassemble en
 *    un seul fichier par le script de build du projet d'origine.
 *
 * Fourni "tel quel", sans garantie. Microsoft et Microsoft Project sont
 * des marques de Microsoft Corporation ; ce fichier n'est ni affilie
 * ni soutenu par Microsoft.
 *
 * Expose : CFB (global, SheetJS) et CSPS17_MPP.readMpp(bytes, CFB) qui
 * retourne { tasks: [...], project: {...}, ... } -- voir
 * parserPlanningMPP() dans index.html pour l'usage cote CSPS17.
 */
/* cfb.js (C) 2013-present SheetJS -- http://sheetjs.com */
var Base64_map="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";function Base64_encode(e){var r="";var t=0,i=0,n=0,a=0,f=0,s=0,l=0;for(var h=0;h<e.length;){t=e.charCodeAt(h++);a=t>>2;i=e.charCodeAt(h++);f=(t&3)<<4|i>>4;n=e.charCodeAt(h++);s=(i&15)<<2|n>>6;l=n&63;if(isNaN(i))s=l=64;else if(isNaN(n))l=64;r+=Base64_map.charAt(a)+Base64_map.charAt(f)+Base64_map.charAt(s)+Base64_map.charAt(l)}return r}function Base64_decode(e){var r="";var t=0,i=0,n=0,a=0,f=0,s=0,l=0;e=e.replace(/[^\w\+\/\=]/g,"");for(var h=0;h<e.length;){a=Base64_map.indexOf(e.charAt(h++));f=Base64_map.indexOf(e.charAt(h++));t=a<<2|f>>4;r+=String.fromCharCode(t);s=Base64_map.indexOf(e.charAt(h++));i=(f&15)<<4|s>>2;if(s!==64)r+=String.fromCharCode(i);l=Base64_map.indexOf(e.charAt(h++));n=(s&3)<<6|l;if(l!==64)r+=String.fromCharCode(n)}return r}var has_buf=function(){return typeof Buffer!=="undefined"&&typeof process!=="undefined"&&typeof process.versions!=="undefined"&&!!process.versions.node}();var Buffer_from=function(){if(typeof Buffer!=="undefined"){var e=!Buffer.from;if(!e)try{Buffer.from("foo","utf8")}catch(r){e=true}return e?function(e,r){return r?new Buffer(e,r):new Buffer(e)}:Buffer.from.bind(Buffer)}return function(){}}();function new_raw_buf(e){if(has_buf){if(Buffer.alloc)return Buffer.alloc(e);var r=new Buffer(e);r.fill(0);return r}return typeof Uint8Array!="undefined"?new Uint8Array(e):new Array(e)}function new_unsafe_buf(e){if(has_buf)return Buffer.allocUnsafe?Buffer.allocUnsafe(e):new Buffer(e);return typeof Uint8Array!="undefined"?new Uint8Array(e):new Array(e)}var s2a=function e(r){if(has_buf)return Buffer_from(r,"binary");return r.split("").map(function(e){return e.charCodeAt(0)&255})};var chr0=/\u0000/g,chr1=/[\u0001-\u0006]/g;var __toBuffer=function(e){var r=[];for(var t=0;t<e[0].length;++t){r.push.apply(r,e[0][t])}return r};var ___toBuffer=__toBuffer;var __utf16le=function(e,r,t){var i=[];for(var n=r;n<t;n+=2)i.push(String.fromCharCode(__readUInt16LE(e,n)));return i.join("").replace(chr0,"")};var ___utf16le=__utf16le;var __hexlify=function(e,r,t){var i=[];for(var n=r;n<r+t;++n)i.push(("0"+e[n].toString(16)).slice(-2));return i.join("")};var ___hexlify=__hexlify;var __bconcat=function(e){if(Array.isArray(e[0]))return[].concat.apply([],e);var r=0,t=0;for(t=0;t<e.length;++t)r+=e[t].length;var i=new Uint8Array(r);for(t=0,r=0;t<e.length;r+=e[t].length,++t)i.set(e[t],r);return i};var bconcat=__bconcat;if(has_buf){__utf16le=function(e,r,t){if(!Buffer.isBuffer(e))return ___utf16le(e,r,t);return e.toString("utf16le",r,t).replace(chr0,"")};__hexlify=function(e,r,t){return Buffer.isBuffer(e)?e.toString("hex",r,r+t):___hexlify(e,r,t)};__toBuffer=function(e){return e[0].length>0&&Buffer.isBuffer(e[0][0])?Buffer.concat(e[0]):___toBuffer(e)};s2a=function(e){return Buffer_from(e,"binary")};bconcat=function(e){return Buffer.isBuffer(e[0])?Buffer.concat(e):__bconcat(e)}}var __readUInt8=function(e,r){return e[r]};var __readUInt16LE=function(e,r){return e[r+1]*(1<<8)+e[r]};var __readInt16LE=function(e,r){var t=e[r+1]*(1<<8)+e[r];return t<32768?t:(65535-t+1)*-1};var __readUInt32LE=function(e,r){return e[r+3]*(1<<24)+(e[r+2]<<16)+(e[r+1]<<8)+e[r]};var __readInt32LE=function(e,r){return(e[r+3]<<24)+(e[r+2]<<16)+(e[r+1]<<8)+e[r]};function ReadShift(e,r){var t,i,n=0;switch(e){case 1:t=__readUInt8(this,this.l);break;case 2:t=(r!=="i"?__readUInt16LE:__readInt16LE)(this,this.l);break;case 4:t=__readInt32LE(this,this.l);break;case 16:n=2;i=__hexlify(this,this.l,e);}this.l+=e;if(n===0)return t;return i}var __writeUInt32LE=function(e,r,t){e[t]=r&255;e[t+1]=r>>>8&255;e[t+2]=r>>>16&255;e[t+3]=r>>>24&255};var __writeInt32LE=function(e,r,t){e[t]=r&255;e[t+1]=r>>8&255;e[t+2]=r>>16&255;e[t+3]=r>>24&255};function WriteShift(e,r,t){var i=0,n=0;switch(t){case"hex":for(;n<e;++n){this[this.l++]=parseInt(r.slice(2*n,2*n+2),16)||0}return this;case"utf16le":var a=this.l+e;for(n=0;n<Math.min(r.length,e);++n){var f=r.charCodeAt(n);this[this.l++]=f&255;this[this.l++]=f>>8}while(this.l<a)this[this.l++]=0;return this;}switch(e){case 1:i=1;this[this.l]=r&255;break;case 2:i=2;this[this.l]=r&255;r>>>=8;this[this.l+1]=r&255;break;case 4:i=4;__writeUInt32LE(this,r,this.l);break;case-4:i=4;__writeInt32LE(this,r,this.l);break;}this.l+=i;return this}function CheckField(e,r){var t=__hexlify(this,this.l,e.length>>1);if(t!==e)throw new Error(r+"Expected "+e+" saw "+t);this.l+=e.length>>1}function prep_blob(e,r){e.l=r;e.read_shift=ReadShift;e.chk=CheckField;e.write_shift=WriteShift}function new_buf(e){var r=new_raw_buf(e);prep_blob(r,0);return r}var CRC32=function(){var e={};e.version="1.2.1";function r(){var e=0,r=new Array(256);for(var t=0;t!=256;++t){e=t;e=e&1?-306674912^e>>>1:e>>>1;e=e&1?-306674912^e>>>1:e>>>1;e=e&1?-306674912^e>>>1:e>>>1;e=e&1?-306674912^e>>>1:e>>>1;e=e&1?-306674912^e>>>1:e>>>1;e=e&1?-306674912^e>>>1:e>>>1;e=e&1?-306674912^e>>>1:e>>>1;e=e&1?-306674912^e>>>1:e>>>1;r[t]=e}return typeof Int32Array!=="undefined"?new Int32Array(r):r}var t=r();function i(e){var r=0,t=0,i=0,n=typeof Int32Array!=="undefined"?new Int32Array(4096):new Array(4096);for(i=0;i!=256;++i)n[i]=e[i];for(i=0;i!=256;++i){t=e[i];for(r=256+i;r<4096;r+=256)t=n[r]=t>>>8^e[t&255]}var a=[];for(i=1;i!=16;++i)a[i-1]=typeof Int32Array!=="undefined"?n.subarray(i*256,i*256+256):n.slice(i*256,i*256+256);return a}var n=i(t);var a=n[0],f=n[1],s=n[2],l=n[3],h=n[4];var o=n[5],u=n[6],c=n[7],v=n[8],_=n[9];var d=n[10],w=n[11],p=n[12],g=n[13],b=n[14];function F(e,r){var i=r^-1;for(var n=0,a=e.length;n<a;)i=i>>>8^t[(i^e.charCodeAt(n++))&255];return~i}function y(e,r){var i=r^-1,n=e.length-15,F=0;for(;F<n;)i=b[e[F++]^i&255]^g[e[F++]^i>>8&255]^p[e[F++]^i>>16&255]^w[e[F++]^i>>>24]^d[e[F++]]^_[e[F++]]^v[e[F++]]^c[e[F++]]^u[e[F++]]^o[e[F++]]^h[e[F++]]^l[e[F++]]^s[e[F++]]^f[e[F++]]^a[e[F++]]^t[e[F++]];n+=15;while(F<n)i=i>>>8^t[(i^e[F++])&255];return~i}function m(e,r){var i=r^-1;for(var n=0,a=e.length,f=0,s=0;n<a;){f=e.charCodeAt(n++);if(f<128){i=i>>>8^t[(i^f)&255]}else if(f<2048){i=i>>>8^t[(i^(192|f>>6&31))&255];i=i>>>8^t[(i^(128|f&63))&255]}else if(f>=55296&&f<57344){f=(f&1023)+64;s=e.charCodeAt(n++)&1023;i=i>>>8^t[(i^(240|f>>8&7))&255];i=i>>>8^t[(i^(128|f>>2&63))&255];i=i>>>8^t[(i^(128|s>>6&15|(f&3)<<4))&255];i=i>>>8^t[(i^(128|s&63))&255]}else{i=i>>>8^t[(i^(224|f>>12&15))&255];i=i>>>8^t[(i^(128|f>>6&63))&255];i=i>>>8^t[(i^(128|f&63))&255]}}return~i}e.table=t;e.bstr=F;e.buf=y;e.str=m;return e}();var CFB=function r(){var e={};e.version="1.2.2";function r(e,r){var t=e.split("/"),i=r.split("/");for(var n=0,a=0,f=Math.min(t.length,i.length);n<f;++n){if(a=t[n].length-i[n].length)return a;if(t[n]!=i[n])return t[n]<i[n]?-1:1}return t.length-i.length}function t(e){if(e.charAt(e.length-1)=="/")return e.slice(0,-1).indexOf("/")===-1?e:t(e.slice(0,-1));var r=e.lastIndexOf("/");return r===-1?e:e.slice(0,r+1)}function i(e){if(e.charAt(e.length-1)=="/")return i(e.slice(0,-1));var r=e.lastIndexOf("/");return r===-1?e:e.slice(r+1)}function n(e,r){if(typeof r==="string")r=new Date(r);var t=r.getHours();t=t<<6|r.getMinutes();t=t<<5|r.getSeconds()>>>1;e.write_shift(2,t);var i=r.getFullYear()-1980;i=i<<4|r.getMonth()+1;i=i<<5|r.getDate();e.write_shift(2,i)}function a(e){var r=e.read_shift(2)&65535;var t=e.read_shift(2)&65535;var i=new Date;var n=t&31;t>>>=5;var a=t&15;t>>>=4;i.setMilliseconds(0);i.setFullYear(t+1980);i.setMonth(a-1);i.setDate(n);var f=r&31;r>>>=5;var s=r&63;r>>>=6;i.setHours(r);i.setMinutes(s);i.setSeconds(f<<1);return i}function f(e){prep_blob(e,0);var r={};var t=0;while(e.l<=e.length-4){var i=e.read_shift(2);var n=e.read_shift(2),a=e.l+n;var f={};switch(i){case 21589:{t=e.read_shift(1);if(t&1)f.mtime=e.read_shift(4);if(n>5){if(t&2)f.atime=e.read_shift(4);if(t&4)f.ctime=e.read_shift(4)}if(f.mtime)f.mt=new Date(f.mtime*1e3)}break;}e.l=a;r[i]=f}return r}var s;function l(){return s||(s=require("fs"))}function h(e,r){if(e[0]==80&&e[1]==75)return ye(e,r);if((e[0]|32)==109&&(e[1]|32)==105)return ke(e,r);if(e.length<512)throw new Error("CFB file size "+e.length+" < 512");var t=3;var i=512;var n=0;var a=0;var f=0;var s=0;var l=0;var h=[];var _=e.slice(0,512);prep_blob(_,0);var w=o(_);t=w[0];switch(t){case 3:i=512;break;case 4:i=4096;break;case 0:if(w[1]==0)return ye(e,r);default:throw new Error("Major Version: Expected 3 or 4 saw "+t);}if(i!==512){_=e.slice(0,i);prep_blob(_,28)}var b=e.slice(0,i);u(_,t);var F=_.read_shift(4,"i");if(t===3&&F!==0)throw new Error("# Directory Sectors: Expected 0 saw "+F);_.l+=4;f=_.read_shift(4,"i");_.l+=4;_.chk("00100000","Mini Stream Cutoff Size: ");s=_.read_shift(4,"i");n=_.read_shift(4,"i");l=_.read_shift(4,"i");a=_.read_shift(4,"i");for(var y=-1,m=0;m<109;++m){y=_.read_shift(4,"i");if(y<0)break;h[m]=y}var x=c(e,i);d(l,a,x,i,h);var I=p(x,f,h,i);I[f].name="!Directory";if(n>0&&s!==E)I[s].name="!MiniFAT";I[h[0]].name="!FAT";I.fat_addrs=h;I.ssz=i;var C={},A=[],B=[],S=[];g(f,I,x,A,n,C,B,s);v(B,S,A);A.shift();var k={FileIndex:B,FullPaths:S};if(r&&r.raw)k.raw={header:b,sectors:x};return k}function o(e){if(e[e.l]==80&&e[e.l+1]==75)return[0,0];e.chk(S,"Header Signature: ");e.l+=16;var r=e.read_shift(2,"u");return[e.read_shift(2,"u"),r]}function u(e,r){var t=9;e.l+=2;switch(t=e.read_shift(2)){case 9:if(r!=3)throw new Error("Sector Shift: Expected 9 saw "+t);break;case 12:if(r!=4)throw new Error("Sector Shift: Expected 12 saw "+t);break;default:throw new Error("Sector Shift: Expected 9 or 12 saw "+t);}e.chk("0600","Mini Sector Shift: ");e.chk("000000000000","Reserved: ")}function c(e,r){var t=Math.ceil(e.length/r)-1;var i=[];for(var n=1;n<t;++n)i[n-1]=e.slice(n*r,(n+1)*r);i[t-1]=e.slice(t*r);return i}function v(e,r,t){var i=0,n=0,a=0,f=0,s=0,l=t.length;var h=[],o=[];for(;i<l;++i){h[i]=o[i]=i;r[i]=t[i]}for(;s<o.length;++s){i=o[s];n=e[i].L;a=e[i].R;f=e[i].C;if(h[i]===i){if(n!==-1&&h[n]!==n)h[i]=h[n];if(a!==-1&&h[a]!==a)h[i]=h[a]}if(f!==-1)h[f]=i;if(n!==-1&&i!=h[i]){h[n]=h[i];if(o.lastIndexOf(n)<s)o.push(n)}if(a!==-1&&i!=h[i]){h[a]=h[i];if(o.lastIndexOf(a)<s)o.push(a)}}for(i=1;i<l;++i)if(h[i]===i){if(a!==-1&&h[a]!==a)h[i]=h[a];else if(n!==-1&&h[n]!==n)h[i]=h[n]}for(i=1;i<l;++i){if(e[i].type===0)continue;s=i;if(s!=h[s])do{s=h[s];r[i]=r[s]+"/"+r[i]}while(s!==0&&-1!==h[s]&&s!=h[s]);h[i]=-1}r[0]+="/";for(i=1;i<l;++i){if(e[i].type!==2)r[i]+="/"}}function _(e,r,t){var i=e.start,n=e.size;var a=[];var f=i;while(t&&n>0&&f>=0){a.push(r.slice(f*B,f*B+B));n-=B;f=__readInt32LE(t,f*4)}if(a.length===0)return new_buf(0);return bconcat(a).slice(0,e.size)}function d(e,r,t,i,n){var a=E;if(e===E){if(r!==0)throw new Error("DIFAT chain shorter than expected")}else if(e!==-1){var f=t[e],s=(i>>>2)-1;if(!f)return;for(var l=0;l<s;++l){if((a=__readInt32LE(f,l*4))===E)break;n.push(a)}if(r>=1)d(__readInt32LE(f,i-4),r-1,t,i,n)}}function w(e,r,t,i,n){var a=[],f=[];if(!n)n=[];var s=i-1,l=0,h=0;for(l=r;l>=0;){n[l]=true;a[a.length]=l;f.push(e[l]);var o=t[Math.floor(l*4/i)];h=l*4&s;if(i<4+h)throw new Error("FAT boundary crossed: "+l+" 4 "+i);if(!e[o])break;l=__readInt32LE(e[o],h)}return{nodes:a,data:__toBuffer([f])}}function p(e,r,t,i){var n=e.length,a=[];var f=[],s=[],l=[];var h=i-1,o=0,u=0,c=0,v=0;for(o=0;o<n;++o){s=[];c=o+r;if(c>=n)c-=n;if(f[c])continue;l=[];var _=[];for(u=c;u>=0;){_[u]=true;f[u]=true;s[s.length]=u;l.push(e[u]);var d=t[Math.floor(u*4/i)];v=u*4&h;if(i<4+v)throw new Error("FAT boundary crossed: "+u+" 4 "+i);if(!e[d])break;u=__readInt32LE(e[d],v);if(_[u])break}a[c]={nodes:s,data:__toBuffer([l])}}return a}function g(e,r,t,i,n,a,f,s){var l=0,h=i.length?2:0;var o=r[e].data;var u=0,c=0,v;for(;u<o.length;u+=128){var d=o.slice(u,u+128);prep_blob(d,64);c=d.read_shift(2);v=__utf16le(d,0,c-h);i.push(v);var p={name:v,type:d.read_shift(1),color:d.read_shift(1),L:d.read_shift(4,"i"),R:d.read_shift(4,"i"),C:d.read_shift(4,"i"),clsid:d.read_shift(16),state:d.read_shift(4,"i"),start:0,size:0};var g=d.read_shift(2)+d.read_shift(2)+d.read_shift(2)+d.read_shift(2);if(g!==0)p.ct=b(d,d.l-8);var F=d.read_shift(2)+d.read_shift(2)+d.read_shift(2)+d.read_shift(2);if(F!==0)p.mt=b(d,d.l-8);p.start=d.read_shift(4,"i");p.size=d.read_shift(4,"i");if(p.size<0&&p.start<0){p.size=p.type=0;p.start=E;p.name=""}if(p.type===5){l=p.start;if(n>0&&l!==E)r[l].name="!StreamData"}else if(p.size>=4096){p.storage="fat";if(r[p.start]===undefined)r[p.start]=w(t,p.start,r.fat_addrs,r.ssz);r[p.start].name=p.name;p.content=r[p.start].data.slice(0,p.size)}else{p.storage="minifat";if(p.size<0)p.size=0;else if(l!==E&&p.start!==E&&r[l]){p.content=_(p,r[l].data,(r[s]||{}).data)}}if(p.content)prep_blob(p.content,0);a[v]=p;f.push(p)}}function b(e,r){return new Date((__readUInt32LE(e,r+4)/1e7*Math.pow(2,32)+__readUInt32LE(e,r)/1e7-11644473600)*1e3)}function F(e,r){l();return h(s.readFileSync(e),r)}function y(e,r){var t=r&&r.type;if(!t){if(has_buf&&Buffer.isBuffer(e))t="buffer"}switch(t||"base64"){case"file":return F(e,r);case"base64":return h(s2a(Base64_decode(e)),r);case"binary":return h(s2a(e),r);}return h(e,r)}function m(e,r){var t=r||{},i=t.root||"Root Entry";if(!e.FullPaths)e.FullPaths=[];if(!e.FileIndex)e.FileIndex=[];if(e.FullPaths.length!==e.FileIndex.length)throw new Error("inconsistent CFB structure");if(e.FullPaths.length===0){e.FullPaths[0]=i+"/";e.FileIndex[0]={name:i,type:5}}if(t.CLSID)e.FileIndex[0].clsid=t.CLSID;x(e)}function x(e){var r="Sh33tJ5";if(CFB.find(e,"/"+r))return;var t=new_buf(4);t[0]=55;t[1]=t[3]=50;t[2]=54;e.FileIndex.push({name:r,type:2,content:t,size:4,L:69,R:69,C:69});e.FullPaths.push(e.FullPaths[0]+r);I(e)}function I(e,n){m(e);var a=false,f=false;for(var s=e.FullPaths.length-1;s>=0;--s){var l=e.FileIndex[s];switch(l.type){case 0:if(f)a=true;else{e.FileIndex.pop();e.FullPaths.pop()}break;case 1:;case 2:;case 5:f=true;if(isNaN(l.R*l.L*l.C))a=true;if(l.R>-1&&l.L>-1&&l.R==l.L)a=true;break;default:a=true;break;}}if(!a&&!n)return;var h=new Date(1987,1,19),o=0;var u=Object.create?Object.create(null):{};var c=[];for(s=0;s<e.FullPaths.length;++s){u[e.FullPaths[s]]=true;if(e.FileIndex[s].type===0)continue;c.push([e.FullPaths[s],e.FileIndex[s]])}for(s=0;s<c.length;++s){var v=t(c[s][0]);f=u[v];while(!f){while(t(v)&&!u[t(v)])v=t(v);c.push([v,{name:i(v).replace("/",""),type:1,clsid:U,ct:h,mt:h,content:null}]);u[v]=true;v=t(c[s][0]);f=u[v]}}c.sort(function(e,t){return r(e[0],t[0])});e.FullPaths=[];e.FileIndex=[];for(s=0;s<c.length;++s){e.FullPaths[s]=c[s][0];e.FileIndex[s]=c[s][1]}for(s=0;s<c.length;++s){var _=e.FileIndex[s];var d=e.FullPaths[s];_.name=i(d).replace("/","");_.L=_.R=_.C=-(_.color=1);_.size=_.content?_.content.length:0;_.start=0;_.clsid=_.clsid||U;if(s===0){_.C=c.length>1?1:-1;_.size=0;_.type=5}else if(d.slice(-1)=="/"){for(o=s+1;o<c.length;++o)if(t(e.FullPaths[o])==d)break;_.C=o>=c.length?-1:o;for(o=s+1;o<c.length;++o)if(t(e.FullPaths[o])==t(d))break;_.R=o>=c.length?-1:o;_.type=1}else{if(t(e.FullPaths[s+1]||"")==t(d))_.R=s+1;_.type=2}}}function C(e,r){var t=r||{};if(t.fileType=="mad")return Ue(e,t);I(e);switch(t.fileType){case"zip":return xe(e,t);}var i=function(e){var r=0,t=0;for(var i=0;i<e.FileIndex.length;++i){var n=e.FileIndex[i];if(!n.content)continue;var a=n.content.length;if(a>0){if(a<4096)r+=a+63>>6;else t+=a+511>>9}}var f=e.FullPaths.length+3>>2;var s=r+7>>3;var l=r+127>>7;var h=s+t+f+l;var o=h+127>>7;var u=o<=109?0:Math.ceil((o-109)/127);while(h+o+u+127>>7>o)u=++o<=109?0:Math.ceil((o-109)/127);var c=[1,u,o,l,f,t,r,0];e.FileIndex[0].size=r<<6;c[7]=(e.FileIndex[0].start=c[0]+c[1]+c[2]+c[3]+c[4]+c[5])+(c[6]+7>>3);return c}(e);var n=new_buf(i[7]<<9);var a=0,f=0;{for(a=0;a<8;++a)n.write_shift(1,k[a]);for(a=0;a<8;++a)n.write_shift(2,0);n.write_shift(2,62);n.write_shift(2,3);n.write_shift(2,65534);n.write_shift(2,9);n.write_shift(2,6);for(a=0;a<3;++a)n.write_shift(2,0);n.write_shift(4,0);n.write_shift(4,i[2]);n.write_shift(4,i[0]+i[1]+i[2]+i[3]-1);n.write_shift(4,0);n.write_shift(4,1<<12);n.write_shift(4,i[3]?i[0]+i[1]+i[2]-1:E);n.write_shift(4,i[3]);n.write_shift(-4,i[1]?i[0]-1:E);n.write_shift(4,i[1]);for(a=0;a<109;++a)n.write_shift(-4,a<i[2]?i[1]+a:-1)}if(i[1]){for(f=0;f<i[1];++f){for(;a<236+f*127;++a)n.write_shift(-4,a<i[2]?i[1]+a:-1);n.write_shift(-4,f===i[1]-1?E:f+1)}}var s=function(e){for(f+=e;a<f-1;++a)n.write_shift(-4,a+1);if(e){++a;n.write_shift(-4,E)}};f=a=0;for(f+=i[1];a<f;++a)n.write_shift(-4,R.DIFSECT);for(f+=i[2];a<f;++a)n.write_shift(-4,R.FATSECT);s(i[3]);s(i[4]);var l=0,h=0;var o=e.FileIndex[0];for(;l<e.FileIndex.length;++l){o=e.FileIndex[l];if(!o.content)continue;h=o.content.length;if(h<4096)continue;o.start=f;s(h+511>>9)}s(i[6]+7>>3);while(n.l&511)n.write_shift(-4,R.ENDOFCHAIN);f=a=0;for(l=0;l<e.FileIndex.length;++l){o=e.FileIndex[l];if(!o.content)continue;h=o.content.length;if(!h||h>=4096)continue;o.start=f;s(h+63>>6)}while(n.l&511)n.write_shift(-4,R.ENDOFCHAIN);for(a=0;a<i[4]<<2;++a){var u=e.FullPaths[a];if(!u||u.length===0){for(l=0;l<17;++l)n.write_shift(4,0);for(l=0;l<3;++l)n.write_shift(4,-1);for(l=0;l<12;++l)n.write_shift(4,0);continue}o=e.FileIndex[a];if(a===0)o.start=o.size?o.start-1:E;var c=a===0&&t.root||o.name;if(c.length>32){console.error("Name "+c+" will be truncated to "+c.slice(0,32));c=c.slice(0,32)}h=2*(c.length+1);n.write_shift(64,c,"utf16le");n.write_shift(2,h);n.write_shift(1,o.type);n.write_shift(1,o.color);n.write_shift(-4,o.L);n.write_shift(-4,o.R);n.write_shift(-4,o.C);if(!o.clsid)for(l=0;l<4;++l)n.write_shift(4,0);else n.write_shift(16,o.clsid,"hex");n.write_shift(4,o.state||0);n.write_shift(4,0);n.write_shift(4,0);n.write_shift(4,0);n.write_shift(4,0);n.write_shift(4,o.start);n.write_shift(4,o.size);n.write_shift(4,0)}for(a=1;a<e.FileIndex.length;++a){o=e.FileIndex[a];if(o.size>=4096){n.l=o.start+1<<9;if(has_buf&&Buffer.isBuffer(o.content)){o.content.copy(n,n.l,0,o.size);n.l+=o.size+511&-512}else{for(l=0;l<o.size;++l)n.write_shift(1,o.content[l]);for(;l&511;++l)n.write_shift(1,0)}}}for(a=1;a<e.FileIndex.length;++a){o=e.FileIndex[a];if(o.size>0&&o.size<4096){if(has_buf&&Buffer.isBuffer(o.content)){o.content.copy(n,n.l,0,o.size);n.l+=o.size+63&-64}else{for(l=0;l<o.size;++l)n.write_shift(1,o.content[l]);for(;l&63;++l)n.write_shift(1,0)}}}if(has_buf){n.l=n.length}else{while(n.l<n.length)n.write_shift(1,0)}return n}function A(e,r){var t=e.FullPaths.map(function(e){return e.toUpperCase()});var i=t.map(function(e){var r=e.split("/");return r[r.length-(e.slice(-1)=="/"?2:1)]});var n=false;if(r.charCodeAt(0)===47){n=true;r=t[0].slice(0,-1)+r}else n=r.indexOf("/")!==-1;var a=r.toUpperCase();var f=n===true?t.indexOf(a):i.indexOf(a);if(f!==-1)return e.FileIndex[f];var s=!a.match(chr1);a=a.replace(chr0,"");if(s)a=a.replace(chr1,"!");for(f=0;f<t.length;++f){if((s?t[f].replace(chr1,"!"):t[f]).replace(chr0,"")==a)return e.FileIndex[f];if((s?i[f].replace(chr1,"!"):i[f]).replace(chr0,"")==a)return e.FileIndex[f]}return null}var B=64;var E=-2;var S="d0cf11e0a1b11ae1";var k=[208,207,17,224,161,177,26,225];var U="00000000000000000000000000000000";var R={MAXREGSECT:-6,DIFSECT:-4,FATSECT:-3,ENDOFCHAIN:E,FREESECT:-1,HEADER_SIGNATURE:S,HEADER_MINOR_VERSION:"3e00",MAXREGSID:-6,NOSTREAM:-1,HEADER_CLSID:U,EntryTypes:["unknown","storage","stream","lockbytes","property","root"]};function z(e,r,t){l();var i=C(e,t);s.writeFileSync(r,i)}function L(e){var r=new Array(e.length);for(var t=0;t<e.length;++t)r[t]=String.fromCharCode(e[t]);return r.join("")}function P(e,r){var t=C(e,r);switch(r&&r.type||"buffer"){case"file":l();s.writeFileSync(r.filename,t);return t;case"binary":return typeof t=="string"?t:L(t);case"base64":return Base64_encode(typeof t=="string"?t:L(t));case"buffer":if(has_buf)return Buffer.isBuffer(t)?t:Buffer_from(t);case"array":return typeof t=="string"?s2a(t):t;}return t}var D;function M(e){try{var r=e.InflateRaw;var t=new r;t._processChunk(new Uint8Array([3,0]),t._finishFlushFlag);if(t.bytesRead)D=e;else throw new Error("zlib does not expose bytesRead")}catch(i){console.error("cannot use native zlib: "+(i.message||i))}}function O(e,r){if(!D)return be(e,r);var t=D.InflateRaw;var i=new t;var n=i._processChunk(e.slice(e.l),i._finishFlushFlag);e.l+=i.bytesRead;return n}function T(e){return D?D.deflateRawSync(e):ue(e)}var N=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];var j=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];var H=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];function $(e){var r=(e<<1|e<<11)&139536|(e<<5|e<<15)&558144;return(r>>16|r>>8|r)&255}var J=typeof Uint8Array!=="undefined";var q=J?new Uint8Array(1<<8):[];for(var G=0;G<1<<8;++G)q[G]=$(G);function V(e,r){var t=q[e&255];if(r<=8)return t>>>8-r;t=t<<8|q[e>>8&255];if(r<=16)return t>>>16-r;t=t<<8|q[e>>16&255];return t>>>24-r}function X(e,r){var t=r&7,i=r>>>3;return(e[i]|(t<=6?0:e[i+1]<<8))>>>t&3}function W(e,r){var t=r&7,i=r>>>3;return(e[i]|(t<=5?0:e[i+1]<<8))>>>t&7}function Y(e,r){var t=r&7,i=r>>>3;return(e[i]|(t<=4?0:e[i+1]<<8))>>>t&15}function Z(e,r){var t=r&7,i=r>>>3;return(e[i]|(t<=3?0:e[i+1]<<8))>>>t&31}function K(e,r){var t=r&7,i=r>>>3;return(e[i]|(t<=1?0:e[i+1]<<8))>>>t&127}function Q(e,r,t){var i=r&7,n=r>>>3,a=(1<<t)-1;var f=e[n]>>>i;if(t<8-i)return f&a;f|=e[n+1]<<8-i;if(t<16-i)return f&a;f|=e[n+2]<<16-i;if(t<24-i)return f&a;f|=e[n+3]<<24-i;return f&a}function ee(e,r,t){var i=r&7,n=r>>>3;if(i<=5)e[n]|=(t&7)<<i;else{e[n]|=t<<i&255;e[n+1]=(t&7)>>8-i}return r+3}function re(e,r,t){var i=r&7,n=r>>>3;t=(t&1)<<i;e[n]|=t;return r+1}function te(e,r,t){var i=r&7,n=r>>>3;t<<=i;e[n]|=t&255;t>>>=8;e[n+1]=t;return r+8}function ie(e,r,t){var i=r&7,n=r>>>3;t<<=i;e[n]|=t&255;t>>>=8;e[n+1]=t&255;e[n+2]=t>>>8;return r+16}function ne(e,r){var t=e.length,i=2*t>r?2*t:r+5,n=0;if(t>=r)return e;if(has_buf){var a=new_unsafe_buf(i);if(e.copy)e.copy(a);else for(;n<e.length;++n)a[n]=e[n];return a}else if(J){var f=new Uint8Array(i);if(f.set)f.set(e);else for(;n<t;++n)f[n]=e[n];return f}e.length=i;return e}function ae(e){var r=new Array(e);for(var t=0;t<e;++t)r[t]=0;return r}function fe(e,r,t){var i=1,n=0,a=0,f=0,s=0,l=e.length;var h=J?new Uint16Array(32):ae(32);for(a=0;a<32;++a)h[a]=0;for(a=l;a<t;++a)e[a]=0;l=e.length;var o=J?new Uint16Array(l):ae(l);for(a=0;a<l;++a){h[n=e[a]]++;if(i<n)i=n;o[a]=0}h[0]=0;for(a=1;a<=i;++a)h[a+16]=s=s+h[a-1]<<1;for(a=0;a<l;++a){s=e[a];if(s!=0)o[a]=h[s+16]++}var u=0;for(a=0;a<l;++a){u=e[a];if(u!=0){s=V(o[a],i)>>i-u;for(f=(1<<i+4-u)-1;f>=0;--f)r[s|f<<u]=u&15|a<<4}}return i}var se=J?new Uint16Array(512):ae(512);var le=J?new Uint16Array(32):ae(32);if(!J){for(var he=0;he<512;++he)se[he]=0;for(he=0;he<32;++he)le[he]=0}(function(){var e=[];var r=0;for(;r<32;r++)e.push(5);fe(e,le,32);var t=[];r=0;for(;r<=143;r++)t.push(8);for(;r<=255;r++)t.push(9);for(;r<=279;r++)t.push(7);for(;r<=287;r++)t.push(8);fe(t,se,288)})();var oe=function Me(){var e=J?new Uint8Array(32768):[];var r=0,t=0;for(;r<H.length-1;++r){for(;t<H[r+1];++t)e[t]=r}for(;t<32768;++t)e[t]=29;var i=J?new Uint8Array(259):[];for(r=0,t=0;r<j.length-1;++r){for(;t<j[r+1];++t)i[t]=r}function n(e,r){var t=0;while(t<e.length){var i=Math.min(65535,e.length-t);var n=t+i==e.length;r.write_shift(1,+n);r.write_shift(2,i);r.write_shift(2,~i&65535);while(i-- >0)r[r.l++]=e[t++]}return r.l}function a(r,t){var n=0;var a=0;var f=J?new Uint16Array(32768):[];while(a<r.length){var s=Math.min(65535,r.length-a);if(s<10){n=ee(t,n,+!!(a+s==r.length));if(n&7)n+=8-(n&7);t.l=n/8|0;t.write_shift(2,s);t.write_shift(2,~s&65535);while(s-- >0)t[t.l++]=r[a++];n=t.l*8;continue}n=ee(t,n,+!!(a+s==r.length)+2);var l=0;while(s-- >0){var h=r[a];l=(l<<5^h)&32767;var o=-1,u=0;if(o=f[l]){o|=a&~32767;if(o>a)o-=32768;if(o<a)while(r[o+u]==r[a+u]&&u<250)++u}if(u>2){h=i[u];if(h<=22)n=te(t,n,q[h+1]>>1)-1;else{te(t,n,3);n+=5;te(t,n,q[h-23]>>5);n+=3}var c=h<8?0:h-4>>2;if(c>0){ie(t,n,u-j[h]);n+=c}h=e[a-o];n=te(t,n,q[h]>>3);n-=3;var v=h<4?0:h-2>>1;if(v>0){ie(t,n,a-o-H[h]);n+=v}for(var _=0;_<u;++_){f[l]=a&32767;l=(l<<5^r[a])&32767;++a}s-=u-1}else{if(h<=143)h=h+48;else n=re(t,n,1);n=te(t,n,q[h]);f[l]=a&32767;++a}}n=te(t,n,0)-1}t.l=(n+7)/8|0;return t.l}return function f(e,r){if(e.length<8)return n(e,r);return a(e,r)}}();function ue(e){var r=new_buf(50+Math.floor(e.length*1.1));var t=oe(e,r);return r.slice(0,t)}var ce=J?new Uint16Array(32768):ae(32768);var ve=J?new Uint16Array(32768):ae(32768);var _e=J?new Uint16Array(128):ae(128);var de=1,we=1;function pe(e,r){var t=Z(e,r)+257;r+=5;var i=Z(e,r)+1;r+=5;var n=Y(e,r)+4;r+=4;var a=0;var f=J?new Uint8Array(19):ae(19);var s=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];var l=1;var h=J?new Uint8Array(8):ae(8);var o=J?new Uint8Array(8):ae(8);var u=f.length;for(var c=0;c<n;++c){f[N[c]]=a=W(e,r);if(l<a)l=a;h[a]++;r+=3}var v=0;h[0]=0;for(c=1;c<=l;++c)o[c]=v=v+h[c-1]<<1;for(c=0;c<u;++c)if((v=f[c])!=0)s[c]=o[v]++;var _=0;for(c=0;c<u;++c){_=f[c];if(_!=0){v=q[s[c]]>>8-_;for(var d=(1<<7-_)-1;d>=0;--d)_e[v|d<<_]=_&7|c<<3}}var w=[];l=1;for(;w.length<t+i;){v=_e[K(e,r)];r+=v&7;switch(v>>>=3){case 16:a=3+X(e,r);r+=2;v=w[w.length-1];while(a-- >0)w.push(v);break;case 17:a=3+W(e,r);r+=3;while(a-- >0)w.push(0);break;case 18:a=11+K(e,r);r+=7;while(a-- >0)w.push(0);break;default:w.push(v);if(l<v)l=v;break;}}var p=w.slice(0,t),g=w.slice(t);for(c=t;c<286;++c)p[c]=0;for(c=i;c<30;++c)g[c]=0;de=fe(p,ce,286);we=fe(g,ve,30);return r}function ge(e,r){if(e[0]==3&&!(e[1]&3)){return[new_raw_buf(r),2]}var t=0;var i=0;var n=new_unsafe_buf(r?r:1<<18);var a=0;var f=n.length>>>0;var s=0,l=0;while((i&1)==0){i=W(e,t);t+=3;if(i>>>1==0){if(t&7)t+=8-(t&7);var h=e[t>>>3]|e[(t>>>3)+1]<<8;t+=32;if(h>0){if(!r&&f<a+h){n=ne(n,a+h);f=n.length}while(h-- >0){n[a++]=e[t>>>3];t+=8}}continue}else if(i>>1==1){s=9;l=5}else{t=pe(e,t);s=de;l=we}for(;;){if(!r&&f<a+32767){n=ne(n,a+32767);f=n.length}var o=Q(e,t,s);var u=i>>>1==1?se[o]:ce[o];t+=u&15;u>>>=4;if((u>>>8&255)===0)n[a++]=u;else if(u==256)break;else{u-=257;var c=u<8?0:u-4>>2;if(c>5)c=0;var v=a+j[u];if(c>0){v+=Q(e,t,c);t+=c}o=Q(e,t,l);u=i>>>1==1?le[o]:ve[o];t+=u&15;u>>>=4;var _=u<4?0:u-2>>1;var d=H[u];if(_>0){d+=Q(e,t,_);t+=_}if(!r&&f<v){n=ne(n,v+100);f=n.length}while(a<v){n[a]=n[a-d];++a}}}}if(r)return[n,t+7>>>3];return[n.slice(0,a),t+7>>>3]}function be(e,r){var t=e.slice(e.l||0);var i=ge(t,r);e.l+=i[1];return i[0]}function Fe(e,r){if(e){if(typeof console!=="undefined")console.error(r)}else throw new Error(r)}function ye(e,r){var t=e;prep_blob(t,0);var i=[],n=[];var a={FileIndex:i,FullPaths:n};m(a,{root:r.root});var s=t.length-4;while((t[s]!=80||t[s+1]!=75||t[s+2]!=5||t[s+3]!=6)&&s>=0)--s;t.l=s+4;t.l+=4;var l=t.read_shift(2);t.l+=6;var h=t.read_shift(4);t.l=h;for(s=0;s<l;++s){t.l+=20;var o=t.read_shift(4);var u=t.read_shift(4);var c=t.read_shift(2);var v=t.read_shift(2);var _=t.read_shift(2);t.l+=8;var d=t.read_shift(4);var w=f(t.slice(t.l+c,t.l+c+v));t.l+=c+v+_;var p=t.l;t.l=d+4;me(t,o,u,a,w);t.l=p}return a}function me(e,r,t,i,n){e.l+=2;var s=e.read_shift(2);var l=e.read_shift(2);var h=a(e);if(s&8257)throw new Error("Unsupported ZIP encryption");var o=e.read_shift(4);var u=e.read_shift(4);var c=e.read_shift(4);var v=e.read_shift(2);var _=e.read_shift(2);var d="";for(var w=0;w<v;++w)d+=String.fromCharCode(e[e.l++]);if(_){var p=f(e.slice(e.l,e.l+_));if((p[21589]||{}).mt)h=p[21589].mt;if(((n||{})[21589]||{}).mt)h=n[21589].mt}e.l+=_;var g=e.slice(e.l,e.l+u);switch(l){case 8:g=O(e,c);break;case 0:break;default:throw new Error("Unsupported ZIP Compression method "+l);}var b=false;if(s&8){o=e.read_shift(4);if(o==134695760){o=e.read_shift(4);b=true}u=e.read_shift(4);c=e.read_shift(4)}if(u!=r)Fe(b,"Bad compressed size: "+r+" != "+u);if(c!=t)Fe(b,"Bad uncompressed size: "+t+" != "+c);var F=CRC32.buf(g,0);if(o>>0!=F>>0)Fe(b,"Bad CRC32 checksum: "+o+" != "+F);ze(i,d,g,{unsafe:true,mt:h})}function xe(e,r){var t=r||{};var i=[],a=[];var f=new_buf(1);var s=t.compression?8:0,l=0;var h=false;if(h)l|=8;var o=0,u=0;var c=0,v=0;var _=e.FullPaths[0],d=_,w=e.FileIndex[0];var p=[];var g=0;for(o=1;o<e.FullPaths.length;++o){d=e.FullPaths[o].slice(_.length);w=e.FileIndex[o];if(!w.size||!w.content||d=="Sh33tJ5")continue;var b=c;var F=new_buf(d.length);for(u=0;u<d.length;++u)F.write_shift(1,d.charCodeAt(u)&127);F=F.slice(0,F.l);p[v]=CRC32.buf(w.content,0);var y=w.content;if(s==8)y=T(y);f=new_buf(30);f.write_shift(4,67324752);f.write_shift(2,20);f.write_shift(2,l);f.write_shift(2,s);if(w.mt)n(f,w.mt);else f.write_shift(4,0);f.write_shift(-4,l&8?0:p[v]);f.write_shift(4,l&8?0:y.length);f.write_shift(4,l&8?0:w.content.length);f.write_shift(2,F.length);f.write_shift(2,0);c+=f.length;i.push(f);c+=F.length;i.push(F);c+=y.length;i.push(y);if(l&8){f=new_buf(12);f.write_shift(-4,p[v]);f.write_shift(4,y.length);f.write_shift(4,w.content.length);c+=f.l;i.push(f)}f=new_buf(46);f.write_shift(4,33639248);f.write_shift(2,0);f.write_shift(2,20);f.write_shift(2,l);f.write_shift(2,s);f.write_shift(4,0);f.write_shift(-4,p[v]);f.write_shift(4,y.length);f.write_shift(4,w.content.length);f.write_shift(2,F.length);f.write_shift(2,0);f.write_shift(2,0);f.write_shift(2,0);f.write_shift(2,0);f.write_shift(4,0);f.write_shift(4,b);g+=f.l;a.push(f);g+=F.length;a.push(F);++v}f=new_buf(22);f.write_shift(4,101010256);f.write_shift(2,0);f.write_shift(2,0);f.write_shift(2,v);f.write_shift(2,v);f.write_shift(4,g);f.write_shift(4,c);f.write_shift(2,0);return bconcat([bconcat(i),bconcat(a),f])}var Ie={htm:"text/html",xml:"text/xml",gif:"image/gif",jpg:"image/jpeg",png:"image/png",mso:"application/x-mso",thmx:"application/vnd.ms-officetheme",sh33tj5:"application/octet-stream"};function Ce(e,r){if(e.ctype)return e.ctype;var t=e.name||"",i=t.match(/\.([^\.]+)$/);if(i&&Ie[i[1]])return Ie[i[1]];if(r){i=(t=r).match(/[\.\\]([^\.\\])+$/);if(i&&Ie[i[1]])return Ie[i[1]]}return"application/octet-stream"}function Ae(e){var r=Base64_encode(e);var t=[];for(var i=0;i<r.length;i+=76)t.push(r.slice(i,i+76));return t.join("\r\n")+"\r\n"}function Be(e){var r=e.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7E-\xFF=]/g,function(e){var r=e.charCodeAt(0).toString(16).toUpperCase();return"="+(r.length==1?"0"+r:r)});r=r.replace(/ $/gm,"=20").replace(/\t$/gm,"=09");if(r.charAt(0)=="\n")r="=0D"+r.slice(1);r=r.replace(/\r(?!\n)/gm,"=0D").replace(/\n\n/gm,"\n=0A").replace(/([^\r\n])\n/gm,"$1=0A");var t=[],i=r.split("\r\n");for(var n=0;n<i.length;++n){var a=i[n];if(a.length==0){t.push("");continue}for(var f=0;f<a.length;){var s=76;var l=a.slice(f,f+s);if(l.charAt(s-1)=="=")s--;else if(l.charAt(s-2)=="=")s-=2;else if(l.charAt(s-3)=="=")s-=3;l=a.slice(f,f+s);f+=s;if(f<a.length)l+="=";t.push(l)}}return t.join("\r\n")}function Ee(e){var r=[];for(var t=0;t<e.length;++t){var i=e[t];while(t<=e.length&&i.charAt(i.length-1)=="=")i=i.slice(0,i.length-1)+e[++t];r.push(i)}for(var n=0;n<r.length;++n)r[n]=r[n].replace(/[=][0-9A-Fa-f]{2}/g,function(e){return String.fromCharCode(parseInt(e.slice(1),16))});return s2a(r.join("\r\n"))}function Se(e,r,t){var i="",n="",a="",f;var s=0;for(;s<10;++s){var l=r[s];if(!l||l.match(/^\s*$/))break;var h=l.match(/^(.*?):\s*([^\s].*)$/);if(h)switch(h[1].toLowerCase()){case"content-location":i=h[2].trim();break;case"content-type":a=h[2].trim();break;case"content-transfer-encoding":n=h[2].trim();break;}}++s;switch(n.toLowerCase()){case"base64":f=s2a(Base64_decode(r.slice(s).join("")));break;case"quoted-printable":f=Ee(r.slice(s));break;default:throw new Error("Unsupported Content-Transfer-Encoding "+n);}var o=ze(e,i.slice(t.length),f,{unsafe:true});if(a)o.ctype=a}function ke(e,r){if(L(e.slice(0,13)).toLowerCase()!="mime-version:")throw new Error("Unsupported MAD header");var t=r&&r.root||"";var i=(has_buf&&Buffer.isBuffer(e)?e.toString("binary"):L(e)).split("\r\n");var n=0,a="";for(n=0;n<i.length;++n){a=i[n];if(!/^Content-Location:/i.test(a))continue;a=a.slice(a.indexOf("file"));if(!t)t=a.slice(0,a.lastIndexOf("/")+1);if(a.slice(0,t.length)==t)continue;while(t.length>0){t=t.slice(0,t.length-1);t=t.slice(0,t.lastIndexOf("/")+1);if(a.slice(0,t.length)==t)break}}var f=(i[1]||"").match(/boundary="(.*?)"/);if(!f)throw new Error("MAD cannot find boundary");var s="--"+(f[1]||"");var l=[],h=[];var o={FileIndex:l,FullPaths:h};m(o);var u,c=0;for(n=0;n<i.length;++n){var v=i[n];if(v!==s&&v!==s+"--")continue;if(c++)Se(o,i.slice(u,n),t);u=n}return o}function Ue(e,r){
var t=r||{};var i=t.boundary||"SheetJS";i="------="+i;var n=["MIME-Version: 1.0",'Content-Type: multipart/related; boundary="'+i.slice(2)+'"',"","",""];var a=e.FullPaths[0],f=a,s=e.FileIndex[0];for(var l=1;l<e.FullPaths.length;++l){f=e.FullPaths[l].slice(a.length);s=e.FileIndex[l];if(!s.size||!s.content||f=="Sh33tJ5")continue;f=f.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7E-\xFF]/g,function(e){return"_x"+e.charCodeAt(0).toString(16)+"_"}).replace(/[\u0080-\uFFFF]/g,function(e){return"_u"+e.charCodeAt(0).toString(16)+"_"});var h=s.content;var o=has_buf&&Buffer.isBuffer(h)?h.toString("binary"):L(h);var u=0,c=Math.min(1024,o.length),v=0;for(var _=0;_<=c;++_)if((v=o.charCodeAt(_))>=32&&v<128)++u;var d=u>=c*4/5;n.push(i);n.push("Content-Location: "+(t.root||"file:///C:/SheetJS/")+f);n.push("Content-Transfer-Encoding: "+(d?"quoted-printable":"base64"));n.push("Content-Type: "+Ce(s,f));n.push("");n.push(d?Be(o):Ae(o))}n.push(i+"--\r\n");return n.join("\r\n")}function Re(e){var r={};m(r,e);return r}function ze(e,r,t,n){var a=n&&n.unsafe;if(!a)m(e);var f=!a&&CFB.find(e,r);if(!f){var s=e.FullPaths[0];if(r.slice(0,s.length)==s)s=r;else{if(s.slice(-1)!="/")s+="/";s=(s+r).replace("//","/")}f={name:i(r),type:2};e.FileIndex.push(f);e.FullPaths.push(s);if(!a)CFB.utils.cfb_gc(e)}f.content=t;f.size=t?t.length:0;if(n){if(n.CLSID)f.clsid=n.CLSID;if(n.mt)f.mt=n.mt;if(n.ct)f.ct=n.ct}return f}function Le(e,r){m(e);var t=CFB.find(e,r);if(t)for(var i=0;i<e.FileIndex.length;++i)if(e.FileIndex[i]==t){e.FileIndex.splice(i,1);e.FullPaths.splice(i,1);return true}return false}function Pe(e,r,t){m(e);var n=CFB.find(e,r);if(n)for(var a=0;a<e.FileIndex.length;++a)if(e.FileIndex[a]==n){e.FileIndex[a].name=i(t);e.FullPaths[a]=t;return true}return false}function De(e){I(e,true)}e.find=A;e.read=y;e.parse=h;e.write=P;e.writeFile=z;e.utils={cfb_new:Re,cfb_add:ze,cfb_del:Le,cfb_mov:Pe,cfb_gc:De,ReadShift:ReadShift,CheckField:CheckField,prep_blob:prep_blob,bconcat:bconcat,use_zlib:M,_deflateRaw:ue,_inflateRaw:be,consts:R};return e}();if(typeof require!=="undefined"&&typeof module!=="undefined"&&typeof DO_NOT_EXPORT_CFB==="undefined"){module.exports=CFB}

var CSPS17_MPP = (function () {
// --- src/mpp/errors.js ---
// Read error with a stable code (for tests and UI) and an English message for the user.
class MppError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'MppError';
    this.code = code;
  }
}


// --- src/mpp/format.js ---
// Opens the OLE2 container and detects the .mpp file version.
// CompObj parsing ported from MPXJ (org.mpxj.mpp.CompObj, MPPReader), LGPL-2.1.

const SUPPORTED_FORMATS = ['MSProject.MPP14', 'MSProject.MPT14'];

// Project versions that save in unsupported formats, for readable error messages.
const LEGACY_FORMATS = {
  'MSProject.MPP4': 'Project 4.0',
  'MSProject.MPP8': 'Project 98',
  'MSProject.MPT8': 'Project 98',
  'MSProject.MPP9': 'Project 2000, 2002 or 2003',
  'MSProject.MPT9': 'Project 2000, 2002 or 2003',
  'MSProject.GLOBAL9': 'Project 2000, 2002 or 2003',
  'MSProject.MPP12': 'Project 2007',
  'MSProject.MPT12': 'Project 2007',
  'MSProject.GLOBAL12': 'Project 2007',
};

const COMPOBJ = '\u0001CompObj';

// Reads CompObj: 28-byte header, then length-prefixed (int32 LE), null-terminated strings.
function readCompObj(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 28;

  const readString = () => {
    if (offset + 4 > bytes.length) return null;
    const length = view.getInt32(offset, true);
    offset += 4;
    if (length <= 0 || offset + length > bytes.length) return null;
    let text = '';
    for (let i = 0; i < length - 1; i++) text += String.fromCharCode(bytes[offset + i]);
    offset += length;
    return text;
  };

  const applicationName = readString();
  if (applicationName === 'Microsoft Project 4.0') {
    return { applicationName, fileFormat: 'MSProject.MPP4' };
  }
  return { applicationName, fileFormat: readString() };
}

// Contents of a stream sitting directly in the container root.
function rootEntry(container, name) {
  for (let i = 0; i < container.FileIndex.length; i++) {
    const entry = container.FileIndex[i];
    const depth = container.FullPaths[i].split('/').filter(Boolean).length;
    if (entry.name === name && depth === 2) return entry;
  }
  return null;
}

// Opens .mpp bytes with cfb (passed in by the caller) and checks the format.
function openMpp(bytes, CFB) {
  let container;
  try {
    container = CFB.read(bytes, { type: 'array' });
  } catch {
    throw new MppError('not-ole', 'This is not a Microsoft Project file, or it is damaged.');
  }

  const compObj = rootEntry(container, COMPOBJ);
  if (!compObj || !compObj.content) {
    throw new MppError('not-mpp', 'This does not look like a Microsoft Project file (.mpp).');
  }

  const { applicationName, fileFormat } = readCompObj(Uint8Array.from(compObj.content));

  if (!fileFormat || !fileFormat.startsWith('MSProject.')) {
    throw new MppError('not-mpp', 'This does not look like a Microsoft Project file (.mpp).');
  }
  if (LEGACY_FORMATS[fileFormat]) {
    throw new MppError('unsupported-version',
      `This file is in ${LEGACY_FORMATS[fileFormat]} format: only files from Project 2010 or later (including Project 365) are supported for now. ` +
      'Open it in Project and save it again in the current format.');
  }
  if (!SUPPORTED_FORMATS.includes(fileFormat)) {
    throw new MppError('unsupported-version', `Unsupported Project format (${fileFormat}).`);
  }

  return { format: fileFormat, applicationName, container };
}


// --- src/mpp/container.js ---
// Access to OLE container streams by path, with optional XOR decryption.
// Encryption logic ported from MPXJ (DocumentInputStreamFactory, EncryptedDocumentInputStream), LGPL-2.1.

// Paths are relative to the root, e.g. "   114/Props" (MPP names can start with spaces).
function streamIndex(container) {
  const index = new Map();
  for (let i = 0; i < container.FullPaths.length; i++) {
    const parts = container.FullPaths[i].split('/');
    const path = parts.slice(1).filter(Boolean).join('/');
    const entry = container.FileIndex[i];
    if (entry.type === 2 && path) index.set(path, entry);
  }
  return index;
}

function getStream(index, path) {
  const entry = index.get(path);
  if (!entry || !entry.content) return null;
  return entry.content instanceof Uint8Array ? entry.content : Uint8Array.from(entry.content);
}

// Some streams in password-protected files are "encrypted" with a single-byte XOR.
function decrypt(data, mask) {
  if (!data || !mask) return data;
  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) out[i] = data[i] ^ mask;
  return out;
}


// --- src/mpp/bytes.js ---
// Little-endian readers and basic MPP value conversions.
// Ported from MPXJ (org.mpxj.common.ByteArrayHelper, org.mpxj.mpp.MPPUtility), LGPL-2.1.

function getShort(data, offset) {
  return data[offset] | (data[offset + 1] << 8);
}

function getInt(data, offset) {
  return (data[offset] | (data[offset + 1] << 8) | (data[offset + 2] << 16) | (data[offset + 3] << 24)) | 0;
}

function getLong(data, offset) {
  const low = BigInt(getInt(data, offset) >>> 0);
  const high = BigInt(getInt(data, offset + 4));
  return (high << 32n) | low;
}

// Same as MPPUtility.getDouble: NaN in the file reads as 0.
function getDouble(data, offset) {
  const value = new DataView(data.buffer, data.byteOffset + offset, 8).getFloat64(0, true);
  return Number.isNaN(value) ? 0 : value;
}

// UTF-16LE string, terminated by a zero char or the end of the array.
function getUnicodeString(data, offset, maxBytes = data.length - offset) {
  const end = Math.min(data.length, offset + maxBytes);
  let text = '';
  for (let i = offset; i + 1 < end; i += 2) {
    const code = getShort(data, i);
    if (code === 0) break;
    text += String.fromCharCode(code);
  }
  return text;
}

// MPP dates count from 1983-12-31. Everything is done in UTC to avoid time zone shifts:
// the result is a zone-less "project local" date.
const EPOCH_MS = Date.UTC(1983, 11, 31);
const DAY_MS = 86400000;

// Same output as Java's LocalDateTime.toString(): YYYY-MM-DDTHH:MM, :SS only when non-zero.
function formatDateTime(ms) {
  const d = new Date(ms);
  const pad = n => String(n).padStart(2, '0');
  let text = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  if (d.getUTCSeconds() !== 0) text += `:${pad(d.getUTCSeconds())}`;
  return text;
}

// Date + time: 2 bytes of time (tenths of a minute) + 2 bytes of days since the epoch.
function getTimestamp(data, offset) {
  const days = getShort(data, offset + 2);
  if (days <= 1 || days === 65535) return null;
  let time = getShort(data, offset);
  if (time === 65535) time = 0;
  const seconds = time * 6;
  // Tiny day counts with non-zero seconds: Project shows these as "NA".
  if (days < 100 && seconds % 60 !== 0) return null;
  return formatDateTime(EPOCH_MS + days * DAY_MS + seconds * 1000);
}

// Date only (2 bytes of days since the epoch), at midnight.
function getDate(data, offset) {
  const days = getShort(data, offset);
  if (days === 65535) return null;
  return formatDateTime(EPOCH_MS + days * DAY_MS);
}

// Date/time as tenths of a minute since the epoch (4-byte int).
function getTimestampFromTenths(data, offset) {
  return formatDateTime(EPOCH_MS + getInt(data, offset) * 6000);
}


// --- src/mpp/props.js ---
// "Props" blocks: list of values identified by a numeric key.
// Ported from MPXJ (org.mpxj.mpp.Props, Props14, PropsKey), LGPL-2.1.

// Keys used by the reader (values from MPXJ PropsKey).
const PropsKey = {
  COMPANY: 37748736,
  MANAGER: 37748737,
  PROJECT_START_DATE: 37748738,
  PROJECT_FINISH_DATE: 37748739,
  TITLE: 37748744,
  SUBJECT: 37748745,
  AUTHOR: 37748748,
  STATUS_DATE: 37748805,
  DURATION_UNITS: 37748757,
  MINUTES_PER_DAY: 37748765,
  MINUTES_PER_WEEK: 37748766,
  DAYS_PER_MONTH: 37753743,
  PASSWORD_FLAG: 893386752,
  PROTECTION_PASSWORD_HASH: 893386756,
  ENCRYPTION_CODE: 893386759,
  TASK_FIELD_MAP: 131092,
  TASK_FIELD_MAP2: 50331668,
  RESOURCE_FIELD_MAP: 131093,
  RESOURCE_FIELD_MAP2: 50331669,
  RELATION_FIELD_MAP: 131094,
  ASSIGNMENT_FIELD_MAP: 131095,
  ASSIGNMENT_FIELD_MAP2: 50331671,
  ENTERPRISE_CUSTOM_FIELD_MAP: 37753797,
};

// Props14 layout: 16-byte header (entry count at offset 12), then for each entry
// length, key and a third int (4 bytes each), the data, and 2-byte alignment.
function readProps14(data) {
  const map = new Map();
  if (data.length < 16) return new Props(map);
  const count = getShort(data, 12);
  let offset = 16;
  for (let found = 0; found < count; found++) {
    if (data.length - offset < 12) break;
    const length = getInt(data, offset);
    const key = getInt(data, offset + 4);
    offset += 12;
    if (data.length - offset < length || length < 1) break;
    map.set(key, data.subarray(offset, offset + length));
    offset += length;
    if (length % 2 !== 0) offset += 1;
  }
  return new Props(map);
}

class Props {
  constructor(map) {
    this.map = map;
  }

  getByteArray(key) {
    return this.map.get(key) ?? null;
  }

  getByte(key) {
    const item = this.map.get(key);
    return item ? item[0] : 0;
  }

  getShort(key) {
    const item = this.map.get(key);
    return item ? getShort(item, 0) : 0;
  }

  getInt(key) {
    const item = this.map.get(key);
    return item ? getInt(item, 0) : 0;
  }

  getTimestamp(key) {
    const item = this.map.get(key);
    return item ? getTimestamp(item, 0) : null;
  }

  getUnicodeString(key) {
    const item = this.map.get(key);
    return item ? getUnicodeString(item, 0) : null;
  }
}


// --- src/mpp/summary.js ---
// OLE document properties (SummaryInformation and DocumentSummaryInformation, MS-OLEPS):
// title, subject, author, manager, company. Replaces the POI library MPXJ uses.

const SUMMARY_PID = { TITLE: 2, SUBJECT: 3, AUTHOR: 4 };
const DOC_SUMMARY_PID = { MANAGER: 14, COMPANY: 15 };

const VT_LPSTR = 0x1e;
const VT_LPWSTR = 0x1f;
const PID_CODEPAGE = 1;

function decode8bit(bytes, codepage) {
  const label = codepage === 65001 ? 'utf-8' : `windows-${codepage}`;
  try {
    return new TextDecoder(label).decode(bytes);
  } catch {
    return Array.from(bytes, b => String.fromCharCode(b)).join('');
  }
}

// Reads the strings of a property set's first section. Returns Map(pid -> string).
// Malformed data: returns what was read so far (Project ignores it too).
function readPropertySetStrings(data) {
  const result = new Map();
  if (!data || data.length < 48 || getShort(data, 0) !== 0xfffe) return result;
  const sets = getInt(data, 24);
  if (sets < 1) return result;
  const section = getInt(data, 44);
  if (section < 0 || section + 8 > data.length) return result;
  const count = getInt(data, section + 4);

  const entries = [];
  for (let i = 0; i < count; i++) {
    const at = section + 8 + i * 8;
    if (at + 8 > data.length) break;
    entries.push({ pid: getInt(data, at), offset: section + getInt(data, at + 4) });
  }

  let codepage = 1252;
  const cp = entries.find(e => e.pid === PID_CODEPAGE);
  if (cp && cp.offset + 6 <= data.length) codepage = getShort(data, cp.offset + 4);

  for (const { pid, offset } of entries) {
    if (offset + 8 > data.length) continue;
    const type = getShort(data, offset);
    const size = getInt(data, offset + 4);
    if (type === VT_LPSTR && size > 0 && offset + 8 + size <= data.length) {
      let bytes = data.subarray(offset + 8, offset + 8 + size);
      if (codepage === 1200) {
        let text = '';
        for (let i = 0; i + 1 < bytes.length; i += 2) {
          const c = getShort(bytes, i);
          if (c === 0) break;
          text += String.fromCharCode(c);
        }
        result.set(pid, text);
        continue;
      }
      const zero = bytes.indexOf(0);
      if (zero >= 0) bytes = bytes.subarray(0, zero);
      result.set(pid, decode8bit(bytes, codepage));
    } else if (type === VT_LPWSTR && size > 0 && offset + 8 + size * 2 <= data.length) {
      let text = '';
      for (let i = 0; i < size; i++) {
        const c = getShort(data, offset + 8 + i * 2);
        if (c === 0) break;
        text += String.fromCharCode(c);
      }
      result.set(pid, text);
    }
  }
  return result;
}


// --- src/mpp/field-tables.js ---
// GENERATED by scripts/oracle/FieldTables.java (data from MPXJ, LGPL-2.1). Do not edit by hand.
// FIELD_SIZES: one char per field index = bytes used in the fixed block (g = 16).
// FIELDS: for the fields we use, matching MPP14 indexes and data type.
const FIELD_SIZES = {
  task: '888488888888880002424444220444442224444444444440000044044044044044000002222222222228024000002400002444044488822200000004800000002200200000000000000000002000000040048840888000000022020222000000000000002020000000000000000000002200000020000000004000200222220400888888844444444444444444444444444422222222220000000000000000000000000000000000022222220000000000000000400000000440400000000000000400000000200204022222222222000404040404040404040404440800000000000000004000000000000000000000804488042800044880428000448804280004488042800044880428000002280044880428000448804280004488042800044880428000448804280008888888888444444444444444444444444444444444444444422222222222222222222222222222200000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000002222222222888888888844444444444444444444444444444444444444440000000000000000000000000000000000000000000000000000000000000000000000222222222222222222220000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000200200000000000000008800gg0g0000044000000000002000g0882448800244880024488002448800244880024488002448800244880024488002448800244880020000000000000000000000000000202244000420000022204444444444444444444444444444444442008004440000000000000000000000000000000000000000222200000000000000000000000004444',
  resource: '40008088000888888882088482840200002000888000000888088880044000000000002200000000000000000000000000000044444444440000044422288822222222220000000020000000400000000002008888888444444444444444444444422222222220000000000000004444400000000000000000000222222204000284424424228244200000040404040404040404040008000020000000000000000000000000000000000088000044008800004400880000440088000044008800004400880000440088000044008800004400880000440088000044000400888888888844444444444444444444444444444444444444442222222222222222222222222222220000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000222002204220000000000000000000000088000040gg0000000000000000000000288288008800880088008800880088008800880088008800200000002000000000000000000000000000000000000000000004004008',
  assignment: '444440088888888080084444428888888088888000020000000000020000000000000000222200002000000000000000004444444444000004442228882222222222200200000000044400000000000888888844444444444444444444442222222222000000000000000444440000000000000000000022222220488000000000000044400000180000000000000000088000044088000044088000044088000044088000044088000044088000044088000044088000044088000044000888888888844444444444444444444444444444444444444440000000000222222222222222222220000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000002000000000000000000000000880040ggg0000000000000000000000000000008800880088008800880088008800880088008800880088',
  relation: '0000004404',
};

const FIELDS = {
  task: {
    WORK: { indexes: [0], type: 'WORK' },
    REMAINING_WORK: { indexes: [4], type: 'WORK' },
    NAME: { indexes: [14], type: 'STRING' },
    WBS: { indexes: [16], type: 'STRING' },
    CONSTRAINT_TYPE: { indexes: [17], type: 'CONSTRAINT' },
    ID: { indexes: [23], type: 'INTEGER' },
    MILESTONE: { indexes: [24], type: 'BOOLEAN' },
    BASELINE_ESTIMATED_DURATION: { indexes: [27], type: 'DURATION' },
    SCHEDULED_DURATION: { indexes: [29, 1340], type: 'DURATION' },
    PERCENT_COMPLETE: { indexes: [32], type: 'PERCENTAGE' },
    SCHEDULED_START: { indexes: [35, 1338], type: 'DATE' },
    SCHEDULED_FINISH: { indexes: [36, 1339], type: 'DATE' },
    LATE_START: { indexes: [39], type: 'DATE' },
    LATE_FINISH: { indexes: [40], type: 'DATE' },
    ACTUAL_START: { indexes: [41], type: 'DATE' },
    ACTUAL_FINISH: { indexes: [42], type: 'DATE' },
    TEXT1: { indexes: [51], type: 'STRING' },
    START1: { indexes: [52], type: 'DATE' },
    FINISH1: { indexes: [53], type: 'DATE' },
    TEXT2: { indexes: [54], type: 'STRING' },
    START2: { indexes: [55], type: 'DATE' },
    FINISH2: { indexes: [56], type: 'DATE' },
    TEXT3: { indexes: [57], type: 'STRING' },
    START3: { indexes: [58], type: 'DATE' },
    FINISH3: { indexes: [59], type: 'DATE' },
    TEXT4: { indexes: [60], type: 'STRING' },
    START4: { indexes: [61], type: 'DATE' },
    FINISH4: { indexes: [62], type: 'DATE' },
    TEXT5: { indexes: [63], type: 'STRING' },
    START5: { indexes: [64], type: 'DATE' },
    FINISH5: { indexes: [65], type: 'DATE' },
    TEXT6: { indexes: [66], type: 'STRING' },
    TEXT7: { indexes: [67], type: 'STRING' },
    TEXT8: { indexes: [68], type: 'STRING' },
    TEXT9: { indexes: [69], type: 'STRING' },
    TEXT10: { indexes: [70], type: 'STRING' },
    FLAG1: { indexes: [72], type: 'BOOLEAN' },
    FLAG2: { indexes: [73], type: 'BOOLEAN' },
    FLAG3: { indexes: [74], type: 'BOOLEAN' },
    FLAG4: { indexes: [75], type: 'BOOLEAN' },
    FLAG5: { indexes: [76], type: 'BOOLEAN' },
    FLAG6: { indexes: [77], type: 'BOOLEAN' },
    FLAG7: { indexes: [78], type: 'BOOLEAN' },
    FLAG8: { indexes: [79], type: 'BOOLEAN' },
    FLAG9: { indexes: [80], type: 'BOOLEAN' },
    FLAG10: { indexes: [81], type: 'BOOLEAN' },
    OUTLINE_LEVEL: { indexes: [85, 249], type: 'SHORT' },
    UNIQUE_ID: { indexes: [86], type: 'INTEGER' },
    NUMBER1: { indexes: [87], type: 'NUMERIC' },
    NUMBER2: { indexes: [88], type: 'NUMERIC' },
    NUMBER3: { indexes: [89], type: 'NUMERIC' },
    NUMBER4: { indexes: [90], type: 'NUMERIC' },
    NUMBER5: { indexes: [91], type: 'NUMERIC' },
    SUMMARY: { indexes: [92], type: 'BOOLEAN' },
    CREATED: { indexes: [93], type: 'DATE' },
    DURATION1: { indexes: [103], type: 'DURATION' },
    DURATION2: { indexes: [104], type: 'DURATION' },
    DURATION3: { indexes: [105], type: 'DURATION' },
    COST1: { indexes: [106], type: 'CURRENCY' },
    COST2: { indexes: [107], type: 'CURRENCY' },
    COST3: { indexes: [108], type: 'CURRENCY' },
    DURATION_UNITS: { indexes: [152], type: 'TIME_UNITS' },
    PARENT_TASK_UNIQUE_ID: { indexes: [160], type: 'INTEGER' },
    BASELINE_DURATION_UNITS: { indexes: [179], type: 'TIME_UNITS' },
    ACTUAL_DURATION_UNITS: { indexes: [181], type: 'TIME_UNITS' },
    DURATION1_UNITS: { indexes: [183], type: 'TIME_UNITS' },
    DURATION2_UNITS: { indexes: [184], type: 'TIME_UNITS' },
    DURATION3_UNITS: { indexes: [185], type: 'TIME_UNITS' },
    RECURRING_DATA: { indexes: [203], type: 'BINARY' },
    SUBPROJECT_TASK_UNIQUE_ID: { indexes: [242], type: 'INTEGER' },
    SUBPROJECT_TASK_ID: { indexes: [255], type: 'INTEGER' },
    COST4: { indexes: [258], type: 'CURRENCY' },
    COST5: { indexes: [259], type: 'CURRENCY' },
    COST6: { indexes: [260], type: 'CURRENCY' },
    COST7: { indexes: [261], type: 'CURRENCY' },
    COST8: { indexes: [262], type: 'CURRENCY' },
    COST9: { indexes: [263], type: 'CURRENCY' },
    COST10: { indexes: [264], type: 'CURRENCY' },
    DATE1: { indexes: [265], type: 'DATE' },
    DATE2: { indexes: [266], type: 'DATE' },
    DATE3: { indexes: [267], type: 'DATE' },
    DATE4: { indexes: [268], type: 'DATE' },
    DATE5: { indexes: [269], type: 'DATE' },
    DATE6: { indexes: [270], type: 'DATE' },
    DATE7: { indexes: [271], type: 'DATE' },
    DATE8: { indexes: [272], type: 'DATE' },
    DATE9: { indexes: [273], type: 'DATE' },
    DATE10: { indexes: [274], type: 'DATE' },
    DURATION4: { indexes: [275], type: 'DURATION' },
    DURATION5: { indexes: [276], type: 'DURATION' },
    DURATION6: { indexes: [277], type: 'DURATION' },
    DURATION7: { indexes: [278], type: 'DURATION' },
    DURATION8: { indexes: [279], type: 'DURATION' },
    DURATION9: { indexes: [280], type: 'DURATION' },
    DURATION10: { indexes: [281], type: 'DURATION' },
    START6: { indexes: [282], type: 'DATE' },
    FINISH6: { indexes: [283], type: 'DATE' },
    START7: { indexes: [284], type: 'DATE' },
    FINISH7: { indexes: [285], type: 'DATE' },
    START8: { indexes: [286], type: 'DATE' },
    FINISH8: { indexes: [287], type: 'DATE' },
    START9: { indexes: [288], type: 'DATE' },
    FINISH9: { indexes: [289], type: 'DATE' },
    START10: { indexes: [290], type: 'DATE' },
    FINISH10: { indexes: [291], type: 'DATE' },
    FLAG11: { indexes: [292], type: 'BOOLEAN' },
    FLAG12: { indexes: [293], type: 'BOOLEAN' },
    FLAG13: { indexes: [294], type: 'BOOLEAN' },
    FLAG14: { indexes: [295], type: 'BOOLEAN' },
    FLAG15: { indexes: [296], type: 'BOOLEAN' },
    FLAG16: { indexes: [297], type: 'BOOLEAN' },
    FLAG17: { indexes: [298], type: 'BOOLEAN' },
    FLAG18: { indexes: [299], type: 'BOOLEAN' },
    FLAG19: { indexes: [300], type: 'BOOLEAN' },
    FLAG20: { indexes: [301], type: 'BOOLEAN' },
    NUMBER6: { indexes: [302], type: 'NUMERIC' },
    NUMBER7: { indexes: [303], type: 'NUMERIC' },
    NUMBER8: { indexes: [304], type: 'NUMERIC' },
    NUMBER9: { indexes: [305], type: 'NUMERIC' },
    NUMBER10: { indexes: [306], type: 'NUMERIC' },
    NUMBER11: { indexes: [307], type: 'NUMERIC' },
    NUMBER12: { indexes: [308], type: 'NUMERIC' },
    NUMBER13: { indexes: [309], type: 'NUMERIC' },
    NUMBER14: { indexes: [310], type: 'NUMERIC' },
    NUMBER15: { indexes: [311], type: 'NUMERIC' },
    NUMBER16: { indexes: [312], type: 'NUMERIC' },
    NUMBER17: { indexes: [313], type: 'NUMERIC' },
    NUMBER18: { indexes: [314], type: 'NUMERIC' },
    NUMBER19: { indexes: [315], type: 'NUMERIC' },
    NUMBER20: { indexes: [316], type: 'NUMERIC' },
    TEXT11: { indexes: [317], type: 'STRING' },
    TEXT12: { indexes: [318], type: 'STRING' },
    TEXT13: { indexes: [319], type: 'STRING' },
    TEXT14: { indexes: [320], type: 'STRING' },
    TEXT15: { indexes: [321], type: 'STRING' },
    TEXT16: { indexes: [322], type: 'STRING' },
    TEXT17: { indexes: [323], type: 'STRING' },
    TEXT18: { indexes: [324], type: 'STRING' },
    TEXT19: { indexes: [325], type: 'STRING' },
    TEXT20: { indexes: [326], type: 'STRING' },
    TEXT21: { indexes: [327], type: 'STRING' },
    TEXT22: { indexes: [328], type: 'STRING' },
    TEXT23: { indexes: [329], type: 'STRING' },
    TEXT24: { indexes: [330], type: 'STRING' },
    TEXT25: { indexes: [331], type: 'STRING' },
    TEXT26: { indexes: [332], type: 'STRING' },
    TEXT27: { indexes: [333], type: 'STRING' },
    TEXT28: { indexes: [334], type: 'STRING' },
    TEXT29: { indexes: [335], type: 'STRING' },
    TEXT30: { indexes: [336], type: 'STRING' },
    DURATION4_UNITS: { indexes: [337], type: 'TIME_UNITS' },
    DURATION5_UNITS: { indexes: [338], type: 'TIME_UNITS' },
    DURATION6_UNITS: { indexes: [339], type: 'TIME_UNITS' },
    DURATION7_UNITS: { indexes: [340], type: 'TIME_UNITS' },
    DURATION8_UNITS: { indexes: [341], type: 'TIME_UNITS' },
    DURATION9_UNITS: { indexes: [342], type: 'TIME_UNITS' },
    DURATION10_UNITS: { indexes: [343], type: 'TIME_UNITS' },
    ENTERPRISE_COST1: { indexes: [599], type: 'CURRENCY' },
    ENTERPRISE_COST2: { indexes: [600], type: 'CURRENCY' },
    ENTERPRISE_COST3: { indexes: [601], type: 'CURRENCY' },
    ENTERPRISE_COST4: { indexes: [602], type: 'CURRENCY' },
    ENTERPRISE_COST5: { indexes: [603], type: 'CURRENCY' },
    ENTERPRISE_COST6: { indexes: [604], type: 'CURRENCY' },
    ENTERPRISE_COST7: { indexes: [605], type: 'CURRENCY' },
    ENTERPRISE_COST8: { indexes: [606], type: 'CURRENCY' },
    ENTERPRISE_COST9: { indexes: [607], type: 'CURRENCY' },
    ENTERPRISE_COST10: { indexes: [608], type: 'CURRENCY' },
    ENTERPRISE_DATE1: { indexes: [609], type: 'DATE' },
    ENTERPRISE_DATE2: { indexes: [610], type: 'DATE' },
    ENTERPRISE_DATE3: { indexes: [611], type: 'DATE' },
    ENTERPRISE_DATE4: { indexes: [612], type: 'DATE' },
    ENTERPRISE_DATE5: { indexes: [613], type: 'DATE' },
    ENTERPRISE_DATE6: { indexes: [614], type: 'DATE' },
    ENTERPRISE_DATE7: { indexes: [615], type: 'DATE' },
    ENTERPRISE_DATE8: { indexes: [616], type: 'DATE' },
    ENTERPRISE_DATE9: { indexes: [617], type: 'DATE' },
    ENTERPRISE_DATE10: { indexes: [618], type: 'DATE' },
    ENTERPRISE_DATE11: { indexes: [619], type: 'DATE' },
    ENTERPRISE_DATE12: { indexes: [620], type: 'DATE' },
    ENTERPRISE_DATE13: { indexes: [621], type: 'DATE' },
    ENTERPRISE_DATE14: { indexes: [622], type: 'DATE' },
    ENTERPRISE_DATE15: { indexes: [623], type: 'DATE' },
    ENTERPRISE_DATE16: { indexes: [624], type: 'DATE' },
    ENTERPRISE_DATE17: { indexes: [625], type: 'DATE' },
    ENTERPRISE_DATE18: { indexes: [626], type: 'DATE' },
    ENTERPRISE_DATE19: { indexes: [627], type: 'DATE' },
    ENTERPRISE_DATE20: { indexes: [628], type: 'DATE' },
    ENTERPRISE_DATE21: { indexes: [629], type: 'DATE' },
    ENTERPRISE_DATE22: { indexes: [630], type: 'DATE' },
    ENTERPRISE_DATE23: { indexes: [631], type: 'DATE' },
    ENTERPRISE_DATE24: { indexes: [632], type: 'DATE' },
    ENTERPRISE_DATE25: { indexes: [633], type: 'DATE' },
    ENTERPRISE_DATE26: { indexes: [634], type: 'DATE' },
    ENTERPRISE_DATE27: { indexes: [635], type: 'DATE' },
    ENTERPRISE_DATE28: { indexes: [636], type: 'DATE' },
    ENTERPRISE_DATE29: { indexes: [637], type: 'DATE' },
    ENTERPRISE_DATE30: { indexes: [638], type: 'DATE' },
    ENTERPRISE_DURATION1: { indexes: [639], type: 'DURATION' },
    ENTERPRISE_DURATION2: { indexes: [640], type: 'DURATION' },
    ENTERPRISE_DURATION3: { indexes: [641], type: 'DURATION' },
    ENTERPRISE_DURATION4: { indexes: [642], type: 'DURATION' },
    ENTERPRISE_DURATION5: { indexes: [643], type: 'DURATION' },
    ENTERPRISE_DURATION6: { indexes: [644], type: 'DURATION' },
    ENTERPRISE_DURATION7: { indexes: [645], type: 'DURATION' },
    ENTERPRISE_DURATION8: { indexes: [646], type: 'DURATION' },
    ENTERPRISE_DURATION9: { indexes: [647], type: 'DURATION' },
    ENTERPRISE_DURATION10: { indexes: [648], type: 'DURATION' },
    ENTERPRISE_DURATION1_UNITS: { indexes: [649], type: 'TIME_UNITS' },
    ENTERPRISE_DURATION2_UNITS: { indexes: [650], type: 'TIME_UNITS' },
    ENTERPRISE_DURATION3_UNITS: { indexes: [651], type: 'TIME_UNITS' },
    ENTERPRISE_DURATION4_UNITS: { indexes: [652], type: 'TIME_UNITS' },
    ENTERPRISE_DURATION5_UNITS: { indexes: [653], type: 'TIME_UNITS' },
    ENTERPRISE_DURATION6_UNITS: { indexes: [654], type: 'TIME_UNITS' },
    ENTERPRISE_DURATION7_UNITS: { indexes: [655], type: 'TIME_UNITS' },
    ENTERPRISE_DURATION8_UNITS: { indexes: [656], type: 'TIME_UNITS' },
    ENTERPRISE_DURATION9_UNITS: { indexes: [657], type: 'TIME_UNITS' },
    ENTERPRISE_DURATION10_UNITS: { indexes: [658], type: 'TIME_UNITS' },
    ENTERPRISE_FLAG1: { indexes: [659], type: 'BOOLEAN' },
    ENTERPRISE_FLAG2: { indexes: [660], type: 'BOOLEAN' },
    ENTERPRISE_FLAG3: { indexes: [661], type: 'BOOLEAN' },
    ENTERPRISE_FLAG4: { indexes: [662], type: 'BOOLEAN' },
    ENTERPRISE_FLAG5: { indexes: [663], type: 'BOOLEAN' },
    ENTERPRISE_FLAG6: { indexes: [664], type: 'BOOLEAN' },
    ENTERPRISE_FLAG7: { indexes: [665], type: 'BOOLEAN' },
    ENTERPRISE_FLAG8: { indexes: [666], type: 'BOOLEAN' },
    ENTERPRISE_FLAG9: { indexes: [667], type: 'BOOLEAN' },
    ENTERPRISE_FLAG10: { indexes: [668], type: 'BOOLEAN' },
    ENTERPRISE_FLAG11: { indexes: [669], type: 'BOOLEAN' },
    ENTERPRISE_FLAG12: { indexes: [670], type: 'BOOLEAN' },
    ENTERPRISE_FLAG13: { indexes: [671], type: 'BOOLEAN' },
    ENTERPRISE_FLAG14: { indexes: [672], type: 'BOOLEAN' },
    ENTERPRISE_FLAG15: { indexes: [673], type: 'BOOLEAN' },
    ENTERPRISE_FLAG16: { indexes: [674], type: 'BOOLEAN' },
    ENTERPRISE_FLAG17: { indexes: [675], type: 'BOOLEAN' },
    ENTERPRISE_FLAG18: { indexes: [676], type: 'BOOLEAN' },
    ENTERPRISE_FLAG19: { indexes: [677], type: 'BOOLEAN' },
    ENTERPRISE_FLAG20: { indexes: [678], type: 'BOOLEAN' },
    ENTERPRISE_NUMBER1: { indexes: [699], type: 'NUMERIC' },
    ENTERPRISE_NUMBER2: { indexes: [700], type: 'NUMERIC' },
    ENTERPRISE_NUMBER3: { indexes: [701], type: 'NUMERIC' },
    ENTERPRISE_NUMBER4: { indexes: [702], type: 'NUMERIC' },
    ENTERPRISE_NUMBER5: { indexes: [703], type: 'NUMERIC' },
    ENTERPRISE_NUMBER6: { indexes: [704], type: 'NUMERIC' },
    ENTERPRISE_NUMBER7: { indexes: [705], type: 'NUMERIC' },
    ENTERPRISE_NUMBER8: { indexes: [706], type: 'NUMERIC' },
    ENTERPRISE_NUMBER9: { indexes: [707], type: 'NUMERIC' },
    ENTERPRISE_NUMBER10: { indexes: [708], type: 'NUMERIC' },
    ENTERPRISE_NUMBER11: { indexes: [709], type: 'NUMERIC' },
    ENTERPRISE_NUMBER12: { indexes: [710], type: 'NUMERIC' },
    ENTERPRISE_NUMBER13: { indexes: [711], type: 'NUMERIC' },
    ENTERPRISE_NUMBER14: { indexes: [712], type: 'NUMERIC' },
    ENTERPRISE_NUMBER15: { indexes: [713], type: 'NUMERIC' },
    ENTERPRISE_NUMBER16: { indexes: [714], type: 'NUMERIC' },
    ENTERPRISE_NUMBER17: { indexes: [715], type: 'NUMERIC' },
    ENTERPRISE_NUMBER18: { indexes: [716], type: 'NUMERIC' },
    ENTERPRISE_NUMBER19: { indexes: [717], type: 'NUMERIC' },
    ENTERPRISE_NUMBER20: { indexes: [718], type: 'NUMERIC' },
    ENTERPRISE_NUMBER21: { indexes: [719], type: 'NUMERIC' },
    ENTERPRISE_NUMBER22: { indexes: [720], type: 'NUMERIC' },
    ENTERPRISE_NUMBER23: { indexes: [721], type: 'NUMERIC' },
    ENTERPRISE_NUMBER24: { indexes: [722], type: 'NUMERIC' },
    ENTERPRISE_NUMBER25: { indexes: [723], type: 'NUMERIC' },
    ENTERPRISE_NUMBER26: { indexes: [724], type: 'NUMERIC' },
    ENTERPRISE_NUMBER27: { indexes: [725], type: 'NUMERIC' },
    ENTERPRISE_NUMBER28: { indexes: [726], type: 'NUMERIC' },
    ENTERPRISE_NUMBER29: { indexes: [727], type: 'NUMERIC' },
    ENTERPRISE_NUMBER30: { indexes: [728], type: 'NUMERIC' },
    ENTERPRISE_NUMBER31: { indexes: [729], type: 'NUMERIC' },
    ENTERPRISE_NUMBER32: { indexes: [730], type: 'NUMERIC' },
    ENTERPRISE_NUMBER33: { indexes: [731], type: 'NUMERIC' },
    ENTERPRISE_NUMBER34: { indexes: [732], type: 'NUMERIC' },
    ENTERPRISE_NUMBER35: { indexes: [733], type: 'NUMERIC' },
    ENTERPRISE_NUMBER36: { indexes: [734], type: 'NUMERIC' },
    ENTERPRISE_NUMBER37: { indexes: [735], type: 'NUMERIC' },
    ENTERPRISE_NUMBER38: { indexes: [736], type: 'NUMERIC' },
    ENTERPRISE_NUMBER39: { indexes: [737], type: 'NUMERIC' },
    ENTERPRISE_NUMBER40: { indexes: [738], type: 'NUMERIC' },
    ENTERPRISE_TEXT1: { indexes: [799], type: 'STRING' },
    ENTERPRISE_TEXT2: { indexes: [800], type: 'STRING' },
    ENTERPRISE_TEXT3: { indexes: [801], type: 'STRING' },
    ENTERPRISE_TEXT4: { indexes: [802], type: 'STRING' },
    ENTERPRISE_TEXT5: { indexes: [803], type: 'STRING' },
    ENTERPRISE_TEXT6: { indexes: [804], type: 'STRING' },
    ENTERPRISE_TEXT7: { indexes: [805], type: 'STRING' },
    ENTERPRISE_TEXT8: { indexes: [806], type: 'STRING' },
    ENTERPRISE_TEXT9: { indexes: [807], type: 'STRING' },
    ENTERPRISE_TEXT10: { indexes: [808], type: 'STRING' },
    ENTERPRISE_TEXT11: { indexes: [809], type: 'STRING' },
    ENTERPRISE_TEXT12: { indexes: [810], type: 'STRING' },
    ENTERPRISE_TEXT13: { indexes: [811], type: 'STRING' },
    ENTERPRISE_TEXT14: { indexes: [812], type: 'STRING' },
    ENTERPRISE_TEXT15: { indexes: [813], type: 'STRING' },
    ENTERPRISE_TEXT16: { indexes: [814], type: 'STRING' },
    ENTERPRISE_TEXT17: { indexes: [815], type: 'STRING' },
    ENTERPRISE_TEXT18: { indexes: [816], type: 'STRING' },
    ENTERPRISE_TEXT19: { indexes: [817], type: 'STRING' },
    ENTERPRISE_TEXT20: { indexes: [818], type: 'STRING' },
    ENTERPRISE_TEXT21: { indexes: [819], type: 'STRING' },
    ENTERPRISE_TEXT22: { indexes: [820], type: 'STRING' },
    ENTERPRISE_TEXT23: { indexes: [821], type: 'STRING' },
    ENTERPRISE_TEXT24: { indexes: [822], type: 'STRING' },
    ENTERPRISE_TEXT25: { indexes: [823], type: 'STRING' },
    ENTERPRISE_TEXT26: { indexes: [824], type: 'STRING' },
    ENTERPRISE_TEXT27: { indexes: [825], type: 'STRING' },
    ENTERPRISE_TEXT28: { indexes: [826], type: 'STRING' },
    ENTERPRISE_TEXT29: { indexes: [827], type: 'STRING' },
    ENTERPRISE_TEXT30: { indexes: [828], type: 'STRING' },
    ENTERPRISE_TEXT31: { indexes: [829], type: 'STRING' },
    ENTERPRISE_TEXT32: { indexes: [830], type: 'STRING' },
    ENTERPRISE_TEXT33: { indexes: [831], type: 'STRING' },
    ENTERPRISE_TEXT34: { indexes: [832], type: 'STRING' },
    ENTERPRISE_TEXT35: { indexes: [833], type: 'STRING' },
    ENTERPRISE_TEXT36: { indexes: [834], type: 'STRING' },
    ENTERPRISE_TEXT37: { indexes: [835], type: 'STRING' },
    ENTERPRISE_TEXT38: { indexes: [836], type: 'STRING' },
    ENTERPRISE_TEXT39: { indexes: [837], type: 'STRING' },
    ENTERPRISE_TEXT40: { indexes: [838], type: 'STRING' },
    TASK_MODE: { indexes: [1280], type: 'TASK_MODE' },
    START: { indexes: [1283], type: 'DATE' },
    FINISH: { indexes: [1284], type: 'DATE' },
    MANUAL_DURATION: { indexes: [1288], type: 'DURATION' },
    MANUAL_DURATION_UNITS: { indexes: [1289], type: 'TIME_UNITS' },
  },
  resource: {
    ID: { indexes: [0], type: 'INTEGER' },
    NAME: { indexes: [1], type: 'STRING' },
    INITIALS: { indexes: [2], type: 'STRING' },
    GROUP: { indexes: [3], type: 'STRING' },
    MAX_UNITS: { indexes: [4], type: 'UNITS' },
    STANDARD_RATE: { indexes: [6], type: 'RATE' },
    TEXT1: { indexes: [8], type: 'STRING' },
    TEXT2: { indexes: [9], type: 'STRING' },
    UNIQUE_ID: { indexes: [27], type: 'INTEGER' },
    TEXT3: { indexes: [30], type: 'STRING' },
    TEXT4: { indexes: [31], type: 'STRING' },
    TEXT5: { indexes: [32], type: 'STRING' },
    AVAILABLE_FROM: { indexes: [57], type: 'DATE' },
    AVAILABLE_TO: { indexes: [58], type: 'DATE' },
    COST_RATE_A: { indexes: [61], type: 'BINARY' },
    STANDARD_RATE_UNITS: { indexes: [70], type: 'RATE_UNITS' },
    TEXT6: { indexes: [97], type: 'STRING' },
    TEXT7: { indexes: [98], type: 'STRING' },
    TEXT8: { indexes: [99], type: 'STRING' },
    TEXT9: { indexes: [100], type: 'STRING' },
    TEXT10: { indexes: [101], type: 'STRING' },
    START1: { indexes: [102], type: 'DATE' },
    START2: { indexes: [103], type: 'DATE' },
    START3: { indexes: [104], type: 'DATE' },
    START4: { indexes: [105], type: 'DATE' },
    START5: { indexes: [106], type: 'DATE' },
    FINISH1: { indexes: [107], type: 'DATE' },
    FINISH2: { indexes: [108], type: 'DATE' },
    FINISH3: { indexes: [109], type: 'DATE' },
    FINISH4: { indexes: [110], type: 'DATE' },
    FINISH5: { indexes: [111], type: 'DATE' },
    NUMBER1: { indexes: [112], type: 'NUMERIC' },
    NUMBER2: { indexes: [113], type: 'NUMERIC' },
    NUMBER3: { indexes: [114], type: 'NUMERIC' },
    NUMBER4: { indexes: [115], type: 'NUMERIC' },
    NUMBER5: { indexes: [116], type: 'NUMERIC' },
    DURATION1: { indexes: [117], type: 'DURATION' },
    DURATION2: { indexes: [118], type: 'DURATION' },
    DURATION3: { indexes: [119], type: 'DURATION' },
    DURATION1_UNITS: { indexes: [120], type: 'TIME_UNITS' },
    DURATION2_UNITS: { indexes: [121], type: 'TIME_UNITS' },
    DURATION3_UNITS: { indexes: [122], type: 'TIME_UNITS' },
    COST1: { indexes: [123], type: 'CURRENCY' },
    COST2: { indexes: [124], type: 'CURRENCY' },
    COST3: { indexes: [125], type: 'CURRENCY' },
    FLAG10: { indexes: [126], type: 'BOOLEAN' },
    FLAG1: { indexes: [127], type: 'BOOLEAN' },
    FLAG2: { indexes: [128], type: 'BOOLEAN' },
    FLAG3: { indexes: [129], type: 'BOOLEAN' },
    FLAG4: { indexes: [130], type: 'BOOLEAN' },
    FLAG5: { indexes: [131], type: 'BOOLEAN' },
    FLAG6: { indexes: [132], type: 'BOOLEAN' },
    FLAG7: { indexes: [133], type: 'BOOLEAN' },
    FLAG8: { indexes: [134], type: 'BOOLEAN' },
    FLAG9: { indexes: [135], type: 'BOOLEAN' },
    COST4: { indexes: [166], type: 'CURRENCY' },
    COST5: { indexes: [167], type: 'CURRENCY' },
    COST6: { indexes: [168], type: 'CURRENCY' },
    COST7: { indexes: [169], type: 'CURRENCY' },
    COST8: { indexes: [170], type: 'CURRENCY' },
    COST9: { indexes: [171], type: 'CURRENCY' },
    COST10: { indexes: [172], type: 'CURRENCY' },
    DATE1: { indexes: [173], type: 'DATE' },
    DATE2: { indexes: [174], type: 'DATE' },
    DATE3: { indexes: [175], type: 'DATE' },
    DATE4: { indexes: [176], type: 'DATE' },
    DATE5: { indexes: [177], type: 'DATE' },
    DATE6: { indexes: [178], type: 'DATE' },
    DATE7: { indexes: [179], type: 'DATE' },
    DATE8: { indexes: [180], type: 'DATE' },
    DATE9: { indexes: [181], type: 'DATE' },
    DATE10: { indexes: [182], type: 'DATE' },
    DURATION4: { indexes: [183], type: 'DURATION' },
    DURATION5: { indexes: [184], type: 'DURATION' },
    DURATION6: { indexes: [185], type: 'DURATION' },
    DURATION7: { indexes: [186], type: 'DURATION' },
    DURATION8: { indexes: [187], type: 'DURATION' },
    DURATION9: { indexes: [188], type: 'DURATION' },
    DURATION10: { indexes: [189], type: 'DURATION' },
    FINISH6: { indexes: [190], type: 'DATE' },
    FINISH7: { indexes: [191], type: 'DATE' },
    FINISH8: { indexes: [192], type: 'DATE' },
    FINISH9: { indexes: [193], type: 'DATE' },
    FINISH10: { indexes: [194], type: 'DATE' },
    FLAG11: { indexes: [195], type: 'BOOLEAN' },
    FLAG12: { indexes: [196], type: 'BOOLEAN' },
    FLAG13: { indexes: [197], type: 'BOOLEAN' },
    FLAG14: { indexes: [198], type: 'BOOLEAN' },
    FLAG15: { indexes: [199], type: 'BOOLEAN' },
    FLAG16: { indexes: [200], type: 'BOOLEAN' },
    FLAG17: { indexes: [201], type: 'BOOLEAN' },
    FLAG18: { indexes: [202], type: 'BOOLEAN' },
    FLAG19: { indexes: [203], type: 'BOOLEAN' },
    FLAG20: { indexes: [204], type: 'BOOLEAN' },
    NUMBER6: { indexes: [205], type: 'NUMERIC' },
    NUMBER7: { indexes: [206], type: 'NUMERIC' },
    NUMBER8: { indexes: [207], type: 'NUMERIC' },
    NUMBER9: { indexes: [208], type: 'NUMERIC' },
    NUMBER10: { indexes: [209], type: 'NUMERIC' },
    NUMBER11: { indexes: [210], type: 'NUMERIC' },
    NUMBER12: { indexes: [211], type: 'NUMERIC' },
    NUMBER13: { indexes: [212], type: 'NUMERIC' },
    NUMBER14: { indexes: [213], type: 'NUMERIC' },
    NUMBER15: { indexes: [214], type: 'NUMERIC' },
    NUMBER16: { indexes: [215], type: 'NUMERIC' },
    NUMBER17: { indexes: [216], type: 'NUMERIC' },
    NUMBER18: { indexes: [217], type: 'NUMERIC' },
    NUMBER19: { indexes: [218], type: 'NUMERIC' },
    NUMBER20: { indexes: [219], type: 'NUMERIC' },
    START6: { indexes: [220], type: 'DATE' },
    START7: { indexes: [221], type: 'DATE' },
    START8: { indexes: [222], type: 'DATE' },
    START9: { indexes: [223], type: 'DATE' },
    START10: { indexes: [224], type: 'DATE' },
    TEXT11: { indexes: [225], type: 'STRING' },
    TEXT12: { indexes: [226], type: 'STRING' },
    TEXT13: { indexes: [227], type: 'STRING' },
    TEXT14: { indexes: [228], type: 'STRING' },
    TEXT15: { indexes: [229], type: 'STRING' },
    TEXT16: { indexes: [230], type: 'STRING' },
    TEXT17: { indexes: [231], type: 'STRING' },
    TEXT18: { indexes: [232], type: 'STRING' },
    TEXT19: { indexes: [233], type: 'STRING' },
    TEXT20: { indexes: [234], type: 'STRING' },
    TEXT21: { indexes: [235], type: 'STRING' },
    TEXT22: { indexes: [236], type: 'STRING' },
    TEXT23: { indexes: [237], type: 'STRING' },
    TEXT24: { indexes: [238], type: 'STRING' },
    TEXT25: { indexes: [239], type: 'STRING' },
    TEXT26: { indexes: [240], type: 'STRING' },
    TEXT27: { indexes: [241], type: 'STRING' },
    TEXT28: { indexes: [242], type: 'STRING' },
    TEXT29: { indexes: [243], type: 'STRING' },
    TEXT30: { indexes: [244], type: 'STRING' },
    DURATION4_UNITS: { indexes: [245], type: 'TIME_UNITS' },
    DURATION5_UNITS: { indexes: [246], type: 'TIME_UNITS' },
    DURATION6_UNITS: { indexes: [247], type: 'TIME_UNITS' },
    DURATION7_UNITS: { indexes: [248], type: 'TIME_UNITS' },
    DURATION8_UNITS: { indexes: [249], type: 'TIME_UNITS' },
    DURATION9_UNITS: { indexes: [250], type: 'TIME_UNITS' },
    DURATION10_UNITS: { indexes: [251], type: 'TIME_UNITS' },
    AVAILABILITY_DATA: { indexes: [276], type: 'BINARY' },
    TYPE: { indexes: [300], type: 'RESOURCE_TYPE' },
    ENTERPRISE_COST1: { indexes: [446], type: 'CURRENCY' },
    ENTERPRISE_COST2: { indexes: [447], type: 'CURRENCY' },
    ENTERPRISE_COST3: { indexes: [448], type: 'CURRENCY' },
    ENTERPRISE_COST4: { indexes: [449], type: 'CURRENCY' },
    ENTERPRISE_COST5: { indexes: [450], type: 'CURRENCY' },
    ENTERPRISE_COST6: { indexes: [451], type: 'CURRENCY' },
    ENTERPRISE_COST7: { indexes: [452], type: 'CURRENCY' },
    ENTERPRISE_COST8: { indexes: [453], type: 'CURRENCY' },
    ENTERPRISE_COST9: { indexes: [454], type: 'CURRENCY' },
    ENTERPRISE_COST10: { indexes: [455], type: 'CURRENCY' },
    ENTERPRISE_DATE1: { indexes: [456], type: 'DATE' },
    ENTERPRISE_DATE2: { indexes: [457], type: 'DATE' },
    ENTERPRISE_DATE3: { indexes: [458], type: 'DATE' },
    ENTERPRISE_DATE4: { indexes: [459], type: 'DATE' },
    ENTERPRISE_DATE5: { indexes: [460], type: 'DATE' },
    ENTERPRISE_DATE6: { indexes: [461], type: 'DATE' },
    ENTERPRISE_DATE7: { indexes: [462], type: 'DATE' },
    ENTERPRISE_DATE8: { indexes: [463], type: 'DATE' },
    ENTERPRISE_DATE9: { indexes: [464], type: 'DATE' },
    ENTERPRISE_DATE10: { indexes: [465], type: 'DATE' },
    ENTERPRISE_DATE11: { indexes: [466], type: 'DATE' },
    ENTERPRISE_DATE12: { indexes: [467], type: 'DATE' },
    ENTERPRISE_DATE13: { indexes: [468], type: 'DATE' },
    ENTERPRISE_DATE14: { indexes: [469], type: 'DATE' },
    ENTERPRISE_DATE15: { indexes: [470], type: 'DATE' },
    ENTERPRISE_DATE16: { indexes: [471], type: 'DATE' },
    ENTERPRISE_DATE17: { indexes: [472], type: 'DATE' },
    ENTERPRISE_DATE18: { indexes: [473], type: 'DATE' },
    ENTERPRISE_DATE19: { indexes: [474], type: 'DATE' },
    ENTERPRISE_DATE20: { indexes: [475], type: 'DATE' },
    ENTERPRISE_DATE21: { indexes: [476], type: 'DATE' },
    ENTERPRISE_DATE22: { indexes: [477], type: 'DATE' },
    ENTERPRISE_DATE23: { indexes: [478], type: 'DATE' },
    ENTERPRISE_DATE24: { indexes: [479], type: 'DATE' },
    ENTERPRISE_DATE25: { indexes: [480], type: 'DATE' },
    ENTERPRISE_DATE26: { indexes: [481], type: 'DATE' },
    ENTERPRISE_DATE27: { indexes: [482], type: 'DATE' },
    ENTERPRISE_DATE28: { indexes: [483], type: 'DATE' },
    ENTERPRISE_DATE29: { indexes: [484], type: 'DATE' },
    ENTERPRISE_DATE30: { indexes: [485], type: 'DATE' },
    ENTERPRISE_DURATION1: { indexes: [486], type: 'DURATION' },
    ENTERPRISE_DURATION2: { indexes: [487], type: 'DURATION' },
    ENTERPRISE_DURATION3: { indexes: [488], type: 'DURATION' },
    ENTERPRISE_DURATION4: { indexes: [489], type: 'DURATION' },
    ENTERPRISE_DURATION5: { indexes: [490], type: 'DURATION' },
    ENTERPRISE_DURATION6: { indexes: [491], type: 'DURATION' },
    ENTERPRISE_DURATION7: { indexes: [492], type: 'DURATION' },
    ENTERPRISE_DURATION8: { indexes: [493], type: 'DURATION' },
    ENTERPRISE_DURATION9: { indexes: [494], type: 'DURATION' },
    ENTERPRISE_DURATION10: { indexes: [495], type: 'DURATION' },
    ENTERPRISE_DURATION1_UNITS: { indexes: [496], type: 'TIME_UNITS' },
    ENTERPRISE_DURATION2_UNITS: { indexes: [497], type: 'TIME_UNITS' },
    ENTERPRISE_DURATION3_UNITS: { indexes: [498], type: 'TIME_UNITS' },
    ENTERPRISE_DURATION4_UNITS: { indexes: [499], type: 'TIME_UNITS' },
    ENTERPRISE_DURATION5_UNITS: { indexes: [500], type: 'TIME_UNITS' },
    ENTERPRISE_DURATION6_UNITS: { indexes: [501], type: 'TIME_UNITS' },
    ENTERPRISE_DURATION7_UNITS: { indexes: [502], type: 'TIME_UNITS' },
    ENTERPRISE_DURATION8_UNITS: { indexes: [503], type: 'TIME_UNITS' },
    ENTERPRISE_DURATION9_UNITS: { indexes: [504], type: 'TIME_UNITS' },
    ENTERPRISE_DURATION10_UNITS: { indexes: [505], type: 'TIME_UNITS' },
    ENTERPRISE_FLAG1: { indexes: [506], type: 'BOOLEAN' },
    ENTERPRISE_FLAG2: { indexes: [507], type: 'BOOLEAN' },
    ENTERPRISE_FLAG3: { indexes: [508], type: 'BOOLEAN' },
    ENTERPRISE_FLAG4: { indexes: [509], type: 'BOOLEAN' },
    ENTERPRISE_FLAG5: { indexes: [510], type: 'BOOLEAN' },
    ENTERPRISE_FLAG6: { indexes: [511], type: 'BOOLEAN' },
    ENTERPRISE_FLAG7: { indexes: [512], type: 'BOOLEAN' },
    ENTERPRISE_FLAG8: { indexes: [513], type: 'BOOLEAN' },
    ENTERPRISE_FLAG9: { indexes: [514], type: 'BOOLEAN' },
    ENTERPRISE_FLAG10: { indexes: [515], type: 'BOOLEAN' },
    ENTERPRISE_FLAG11: { indexes: [516], type: 'BOOLEAN' },
    ENTERPRISE_FLAG12: { indexes: [517], type: 'BOOLEAN' },
    ENTERPRISE_FLAG13: { indexes: [518], type: 'BOOLEAN' },
    ENTERPRISE_FLAG14: { indexes: [519], type: 'BOOLEAN' },
    ENTERPRISE_FLAG15: { indexes: [520], type: 'BOOLEAN' },
    ENTERPRISE_FLAG16: { indexes: [521], type: 'BOOLEAN' },
    ENTERPRISE_FLAG17: { indexes: [522], type: 'BOOLEAN' },
    ENTERPRISE_FLAG18: { indexes: [523], type: 'BOOLEAN' },
    ENTERPRISE_FLAG19: { indexes: [524], type: 'BOOLEAN' },
    ENTERPRISE_FLAG20: { indexes: [525], type: 'BOOLEAN' },
    ENTERPRISE_NUMBER1: { indexes: [546], type: 'NUMERIC' },
    ENTERPRISE_NUMBER2: { indexes: [547], type: 'NUMERIC' },
    ENTERPRISE_NUMBER3: { indexes: [548], type: 'NUMERIC' },
    ENTERPRISE_NUMBER4: { indexes: [549], type: 'NUMERIC' },
    ENTERPRISE_NUMBER5: { indexes: [550], type: 'NUMERIC' },
    ENTERPRISE_NUMBER6: { indexes: [551], type: 'NUMERIC' },
    ENTERPRISE_NUMBER7: { indexes: [552], type: 'NUMERIC' },
    ENTERPRISE_NUMBER8: { indexes: [553], type: 'NUMERIC' },
    ENTERPRISE_NUMBER9: { indexes: [554], type: 'NUMERIC' },
    ENTERPRISE_NUMBER10: { indexes: [555], type: 'NUMERIC' },
    ENTERPRISE_NUMBER11: { indexes: [556], type: 'NUMERIC' },
    ENTERPRISE_NUMBER12: { indexes: [557], type: 'NUMERIC' },
    ENTERPRISE_NUMBER13: { indexes: [558], type: 'NUMERIC' },
    ENTERPRISE_NUMBER14: { indexes: [559], type: 'NUMERIC' },
    ENTERPRISE_NUMBER15: { indexes: [560], type: 'NUMERIC' },
    ENTERPRISE_NUMBER16: { indexes: [561], type: 'NUMERIC' },
    ENTERPRISE_NUMBER17: { indexes: [562], type: 'NUMERIC' },
    ENTERPRISE_NUMBER18: { indexes: [563], type: 'NUMERIC' },
    ENTERPRISE_NUMBER19: { indexes: [564], type: 'NUMERIC' },
    ENTERPRISE_NUMBER20: { indexes: [565], type: 'NUMERIC' },
    ENTERPRISE_NUMBER21: { indexes: [566], type: 'NUMERIC' },
    ENTERPRISE_NUMBER22: { indexes: [567], type: 'NUMERIC' },
    ENTERPRISE_NUMBER23: { indexes: [568], type: 'NUMERIC' },
    ENTERPRISE_NUMBER24: { indexes: [569], type: 'NUMERIC' },
    ENTERPRISE_NUMBER25: { indexes: [570], type: 'NUMERIC' },
    ENTERPRISE_NUMBER26: { indexes: [571], type: 'NUMERIC' },
    ENTERPRISE_NUMBER27: { indexes: [572], type: 'NUMERIC' },
    ENTERPRISE_NUMBER28: { indexes: [573], type: 'NUMERIC' },
    ENTERPRISE_NUMBER29: { indexes: [574], type: 'NUMERIC' },
    ENTERPRISE_NUMBER30: { indexes: [575], type: 'NUMERIC' },
    ENTERPRISE_NUMBER31: { indexes: [576], type: 'NUMERIC' },
    ENTERPRISE_NUMBER32: { indexes: [577], type: 'NUMERIC' },
    ENTERPRISE_NUMBER33: { indexes: [578], type: 'NUMERIC' },
    ENTERPRISE_NUMBER34: { indexes: [579], type: 'NUMERIC' },
    ENTERPRISE_NUMBER35: { indexes: [580], type: 'NUMERIC' },
    ENTERPRISE_NUMBER36: { indexes: [581], type: 'NUMERIC' },
    ENTERPRISE_NUMBER37: { indexes: [582], type: 'NUMERIC' },
    ENTERPRISE_NUMBER38: { indexes: [583], type: 'NUMERIC' },
    ENTERPRISE_NUMBER39: { indexes: [584], type: 'NUMERIC' },
    ENTERPRISE_NUMBER40: { indexes: [585], type: 'NUMERIC' },
    ENTERPRISE_TEXT1: { indexes: [646], type: 'STRING' },
    ENTERPRISE_TEXT2: { indexes: [647], type: 'STRING' },
    ENTERPRISE_TEXT3: { indexes: [648], type: 'STRING' },
    ENTERPRISE_TEXT4: { indexes: [649], type: 'STRING' },
    ENTERPRISE_TEXT5: { indexes: [650], type: 'STRING' },
    ENTERPRISE_TEXT6: { indexes: [651], type: 'STRING' },
    ENTERPRISE_TEXT7: { indexes: [652], type: 'STRING' },
    ENTERPRISE_TEXT8: { indexes: [653], type: 'STRING' },
    ENTERPRISE_TEXT9: { indexes: [654], type: 'STRING' },
    ENTERPRISE_TEXT10: { indexes: [655], type: 'STRING' },
    ENTERPRISE_TEXT11: { indexes: [656], type: 'STRING' },
    ENTERPRISE_TEXT12: { indexes: [657], type: 'STRING' },
    ENTERPRISE_TEXT13: { indexes: [658], type: 'STRING' },
    ENTERPRISE_TEXT14: { indexes: [659], type: 'STRING' },
    ENTERPRISE_TEXT15: { indexes: [660], type: 'STRING' },
    ENTERPRISE_TEXT16: { indexes: [661], type: 'STRING' },
    ENTERPRISE_TEXT17: { indexes: [662], type: 'STRING' },
    ENTERPRISE_TEXT18: { indexes: [663], type: 'STRING' },
    ENTERPRISE_TEXT19: { indexes: [664], type: 'STRING' },
    ENTERPRISE_TEXT20: { indexes: [665], type: 'STRING' },
    ENTERPRISE_TEXT21: { indexes: [666], type: 'STRING' },
    ENTERPRISE_TEXT22: { indexes: [667], type: 'STRING' },
    ENTERPRISE_TEXT23: { indexes: [668], type: 'STRING' },
    ENTERPRISE_TEXT24: { indexes: [669], type: 'STRING' },
    ENTERPRISE_TEXT25: { indexes: [670], type: 'STRING' },
    ENTERPRISE_TEXT26: { indexes: [671], type: 'STRING' },
    ENTERPRISE_TEXT27: { indexes: [672], type: 'STRING' },
    ENTERPRISE_TEXT28: { indexes: [673], type: 'STRING' },
    ENTERPRISE_TEXT29: { indexes: [674], type: 'STRING' },
    ENTERPRISE_TEXT30: { indexes: [675], type: 'STRING' },
    ENTERPRISE_TEXT31: { indexes: [676], type: 'STRING' },
    ENTERPRISE_TEXT32: { indexes: [677], type: 'STRING' },
    ENTERPRISE_TEXT33: { indexes: [678], type: 'STRING' },
    ENTERPRISE_TEXT34: { indexes: [679], type: 'STRING' },
    ENTERPRISE_TEXT35: { indexes: [680], type: 'STRING' },
    ENTERPRISE_TEXT36: { indexes: [681], type: 'STRING' },
    ENTERPRISE_TEXT37: { indexes: [682], type: 'STRING' },
    ENTERPRISE_TEXT38: { indexes: [683], type: 'STRING' },
    ENTERPRISE_TEXT39: { indexes: [684], type: 'STRING' },
    ENTERPRISE_TEXT40: { indexes: [685], type: 'STRING' },
  },
  assignment: {
    UNIQUE_ID: { indexes: [0], type: 'INTEGER' },
    TASK_UNIQUE_ID: { indexes: [1], type: 'INTEGER' },
    RESOURCE_UNIQUE_ID: { indexes: [2], type: 'INTEGER' },
    ASSIGNMENT_UNITS: { indexes: [7], type: 'UNITS' },
    WORK: { indexes: [8], type: 'WORK' },
    START: { indexes: [20], type: 'DATE' },
    FINISH: { indexes: [21], type: 'DATE' },
    TEXT1: { indexes: [88], type: 'STRING' },
    TEXT2: { indexes: [89], type: 'STRING' },
    TEXT3: { indexes: [90], type: 'STRING' },
    TEXT4: { indexes: [91], type: 'STRING' },
    TEXT5: { indexes: [92], type: 'STRING' },
    TEXT6: { indexes: [93], type: 'STRING' },
    TEXT7: { indexes: [94], type: 'STRING' },
    TEXT8: { indexes: [95], type: 'STRING' },
    TEXT9: { indexes: [96], type: 'STRING' },
    TEXT10: { indexes: [97], type: 'STRING' },
    START1: { indexes: [98], type: 'DATE' },
    START2: { indexes: [99], type: 'DATE' },
    START3: { indexes: [100], type: 'DATE' },
    START4: { indexes: [101], type: 'DATE' },
    START5: { indexes: [102], type: 'DATE' },
    FINISH1: { indexes: [103], type: 'DATE' },
    FINISH2: { indexes: [104], type: 'DATE' },
    FINISH3: { indexes: [105], type: 'DATE' },
    FINISH4: { indexes: [106], type: 'DATE' },
    FINISH5: { indexes: [107], type: 'DATE' },
    NUMBER1: { indexes: [108], type: 'NUMERIC' },
    NUMBER2: { indexes: [109], type: 'NUMERIC' },
    NUMBER3: { indexes: [110], type: 'NUMERIC' },
    NUMBER4: { indexes: [111], type: 'NUMERIC' },
    NUMBER5: { indexes: [112], type: 'NUMERIC' },
    DURATION1: { indexes: [113], type: 'DURATION' },
    DURATION2: { indexes: [114], type: 'DURATION' },
    DURATION3: { indexes: [115], type: 'DURATION' },
    DURATION1_UNITS: { indexes: [116], type: 'TIME_UNITS' },
    DURATION2_UNITS: { indexes: [117], type: 'TIME_UNITS' },
    DURATION3_UNITS: { indexes: [118], type: 'TIME_UNITS' },
    COST1: { indexes: [119], type: 'CURRENCY' },
    COST2: { indexes: [120], type: 'CURRENCY' },
    COST3: { indexes: [121], type: 'CURRENCY' },
    FLAG10: { indexes: [122], type: 'BOOLEAN' },
    FLAG1: { indexes: [123], type: 'BOOLEAN' },
    FLAG2: { indexes: [124], type: 'BOOLEAN' },
    FLAG3: { indexes: [125], type: 'BOOLEAN' },
    FLAG4: { indexes: [126], type: 'BOOLEAN' },
    FLAG5: { indexes: [127], type: 'BOOLEAN' },
    FLAG6: { indexes: [128], type: 'BOOLEAN' },
    FLAG7: { indexes: [129], type: 'BOOLEAN' },
    FLAG8: { indexes: [130], type: 'BOOLEAN' },
    FLAG9: { indexes: [131], type: 'BOOLEAN' },
    COST4: { indexes: [159], type: 'CURRENCY' },
    COST5: { indexes: [160], type: 'CURRENCY' },
    COST6: { indexes: [161], type: 'CURRENCY' },
    COST7: { indexes: [162], type: 'CURRENCY' },
    COST8: { indexes: [163], type: 'CURRENCY' },
    COST9: { indexes: [164], type: 'CURRENCY' },
    COST10: { indexes: [165], type: 'CURRENCY' },
    DATE1: { indexes: [166], type: 'DATE' },
    DATE2: { indexes: [167], type: 'DATE' },
    DATE3: { indexes: [168], type: 'DATE' },
    DATE4: { indexes: [169], type: 'DATE' },
    DATE5: { indexes: [170], type: 'DATE' },
    DATE6: { indexes: [171], type: 'DATE' },
    DATE7: { indexes: [172], type: 'DATE' },
    DATE8: { indexes: [173], type: 'DATE' },
    DATE9: { indexes: [174], type: 'DATE' },
    DATE10: { indexes: [175], type: 'DATE' },
    DURATION4: { indexes: [176], type: 'DURATION' },
    DURATION5: { indexes: [177], type: 'DURATION' },
    DURATION6: { indexes: [178], type: 'DURATION' },
    DURATION7: { indexes: [179], type: 'DURATION' },
    DURATION8: { indexes: [180], type: 'DURATION' },
    DURATION9: { indexes: [181], type: 'DURATION' },
    DURATION10: { indexes: [182], type: 'DURATION' },
    FINISH6: { indexes: [183], type: 'DATE' },
    FINISH7: { indexes: [184], type: 'DATE' },
    FINISH8: { indexes: [185], type: 'DATE' },
    FINISH9: { indexes: [186], type: 'DATE' },
    FINISH10: { indexes: [187], type: 'DATE' },
    FLAG11: { indexes: [188], type: 'BOOLEAN' },
    FLAG12: { indexes: [189], type: 'BOOLEAN' },
    FLAG13: { indexes: [190], type: 'BOOLEAN' },
    FLAG14: { indexes: [191], type: 'BOOLEAN' },
    FLAG15: { indexes: [192], type: 'BOOLEAN' },
    FLAG16: { indexes: [193], type: 'BOOLEAN' },
    FLAG17: { indexes: [194], type: 'BOOLEAN' },
    FLAG18: { indexes: [195], type: 'BOOLEAN' },
    FLAG19: { indexes: [196], type: 'BOOLEAN' },
    FLAG20: { indexes: [197], type: 'BOOLEAN' },
    NUMBER6: { indexes: [198], type: 'NUMERIC' },
    NUMBER7: { indexes: [199], type: 'NUMERIC' },
    NUMBER8: { indexes: [200], type: 'NUMERIC' },
    NUMBER9: { indexes: [201], type: 'NUMERIC' },
    NUMBER10: { indexes: [202], type: 'NUMERIC' },
    NUMBER11: { indexes: [203], type: 'NUMERIC' },
    NUMBER12: { indexes: [204], type: 'NUMERIC' },
    NUMBER13: { indexes: [205], type: 'NUMERIC' },
    NUMBER14: { indexes: [206], type: 'NUMERIC' },
    NUMBER15: { indexes: [207], type: 'NUMERIC' },
    NUMBER16: { indexes: [208], type: 'NUMERIC' },
    NUMBER17: { indexes: [209], type: 'NUMERIC' },
    NUMBER18: { indexes: [210], type: 'NUMERIC' },
    NUMBER19: { indexes: [211], type: 'NUMERIC' },
    NUMBER20: { indexes: [212], type: 'NUMERIC' },
    START6: { indexes: [213], type: 'DATE' },
    START7: { indexes: [214], type: 'DATE' },
    START8: { indexes: [215], type: 'DATE' },
    START9: { indexes: [216], type: 'DATE' },
    START10: { indexes: [217], type: 'DATE' },
    TEXT11: { indexes: [218], type: 'STRING' },
    TEXT12: { indexes: [219], type: 'STRING' },
    TEXT13: { indexes: [220], type: 'STRING' },
    TEXT14: { indexes: [221], type: 'STRING' },
    TEXT15: { indexes: [222], type: 'STRING' },
    TEXT16: { indexes: [223], type: 'STRING' },
    TEXT17: { indexes: [224], type: 'STRING' },
    TEXT18: { indexes: [225], type: 'STRING' },
    TEXT19: { indexes: [226], type: 'STRING' },
    TEXT20: { indexes: [227], type: 'STRING' },
    TEXT21: { indexes: [228], type: 'STRING' },
    TEXT22: { indexes: [229], type: 'STRING' },
    TEXT23: { indexes: [230], type: 'STRING' },
    TEXT24: { indexes: [231], type: 'STRING' },
    TEXT25: { indexes: [232], type: 'STRING' },
    TEXT26: { indexes: [233], type: 'STRING' },
    TEXT27: { indexes: [234], type: 'STRING' },
    TEXT28: { indexes: [235], type: 'STRING' },
    TEXT29: { indexes: [236], type: 'STRING' },
    TEXT30: { indexes: [237], type: 'STRING' },
    DURATION4_UNITS: { indexes: [238], type: 'TIME_UNITS' },
    DURATION5_UNITS: { indexes: [239], type: 'TIME_UNITS' },
    DURATION6_UNITS: { indexes: [240], type: 'TIME_UNITS' },
    DURATION7_UNITS: { indexes: [241], type: 'TIME_UNITS' },
    DURATION8_UNITS: { indexes: [242], type: 'TIME_UNITS' },
    DURATION9_UNITS: { indexes: [243], type: 'TIME_UNITS' },
    DURATION10_UNITS: { indexes: [244], type: 'TIME_UNITS' },
    ENTERPRISE_COST1: { indexes: [381], type: 'CURRENCY' },
    ENTERPRISE_COST2: { indexes: [382], type: 'CURRENCY' },
    ENTERPRISE_COST3: { indexes: [383], type: 'CURRENCY' },
    ENTERPRISE_COST4: { indexes: [384], type: 'CURRENCY' },
    ENTERPRISE_COST5: { indexes: [385], type: 'CURRENCY' },
    ENTERPRISE_COST6: { indexes: [386], type: 'CURRENCY' },
    ENTERPRISE_COST7: { indexes: [387], type: 'CURRENCY' },
    ENTERPRISE_COST8: { indexes: [388], type: 'CURRENCY' },
    ENTERPRISE_COST9: { indexes: [389], type: 'CURRENCY' },
    ENTERPRISE_COST10: { indexes: [390], type: 'CURRENCY' },
    ENTERPRISE_DATE1: { indexes: [391], type: 'DATE' },
    ENTERPRISE_DATE2: { indexes: [392], type: 'DATE' },
    ENTERPRISE_DATE3: { indexes: [393], type: 'DATE' },
    ENTERPRISE_DATE4: { indexes: [394], type: 'DATE' },
    ENTERPRISE_DATE5: { indexes: [395], type: 'DATE' },
    ENTERPRISE_DATE6: { indexes: [396], type: 'DATE' },
    ENTERPRISE_DATE7: { indexes: [397], type: 'DATE' },
    ENTERPRISE_DATE8: { indexes: [398], type: 'DATE' },
    ENTERPRISE_DATE9: { indexes: [399], type: 'DATE' },
    ENTERPRISE_DATE10: { indexes: [400], type: 'DATE' },
    ENTERPRISE_DATE11: { indexes: [401], type: 'DATE' },
    ENTERPRISE_DATE12: { indexes: [402], type: 'DATE' },
    ENTERPRISE_DATE13: { indexes: [403], type: 'DATE' },
    ENTERPRISE_DATE14: { indexes: [404], type: 'DATE' },
    ENTERPRISE_DATE15: { indexes: [405], type: 'DATE' },
    ENTERPRISE_DATE16: { indexes: [406], type: 'DATE' },
    ENTERPRISE_DATE17: { indexes: [407], type: 'DATE' },
    ENTERPRISE_DATE18: { indexes: [408], type: 'DATE' },
    ENTERPRISE_DATE19: { indexes: [409], type: 'DATE' },
    ENTERPRISE_DATE20: { indexes: [410], type: 'DATE' },
    ENTERPRISE_DATE21: { indexes: [411], type: 'DATE' },
    ENTERPRISE_DATE22: { indexes: [412], type: 'DATE' },
    ENTERPRISE_DATE23: { indexes: [413], type: 'DATE' },
    ENTERPRISE_DATE24: { indexes: [414], type: 'DATE' },
    ENTERPRISE_DATE25: { indexes: [415], type: 'DATE' },
    ENTERPRISE_DATE26: { indexes: [416], type: 'DATE' },
    ENTERPRISE_DATE27: { indexes: [417], type: 'DATE' },
    ENTERPRISE_DATE28: { indexes: [418], type: 'DATE' },
    ENTERPRISE_DATE29: { indexes: [419], type: 'DATE' },
    ENTERPRISE_DATE30: { indexes: [420], type: 'DATE' },
    ENTERPRISE_DURATION1: { indexes: [421], type: 'DURATION' },
    ENTERPRISE_DURATION2: { indexes: [422], type: 'DURATION' },
    ENTERPRISE_DURATION3: { indexes: [423], type: 'DURATION' },
    ENTERPRISE_DURATION4: { indexes: [424], type: 'DURATION' },
    ENTERPRISE_DURATION5: { indexes: [425], type: 'DURATION' },
    ENTERPRISE_DURATION6: { indexes: [426], type: 'DURATION' },
    ENTERPRISE_DURATION7: { indexes: [427], type: 'DURATION' },
    ENTERPRISE_DURATION8: { indexes: [428], type: 'DURATION' },
    ENTERPRISE_DURATION9: { indexes: [429], type: 'DURATION' },
    ENTERPRISE_DURATION10: { indexes: [430], type: 'DURATION' },
    ENTERPRISE_FLAG1: { indexes: [441], type: 'BOOLEAN' },
    ENTERPRISE_FLAG2: { indexes: [442], type: 'BOOLEAN' },
    ENTERPRISE_FLAG3: { indexes: [443], type: 'BOOLEAN' },
    ENTERPRISE_FLAG4: { indexes: [444], type: 'BOOLEAN' },
    ENTERPRISE_FLAG5: { indexes: [445], type: 'BOOLEAN' },
    ENTERPRISE_FLAG6: { indexes: [446], type: 'BOOLEAN' },
    ENTERPRISE_FLAG7: { indexes: [447], type: 'BOOLEAN' },
    ENTERPRISE_FLAG8: { indexes: [448], type: 'BOOLEAN' },
    ENTERPRISE_FLAG9: { indexes: [449], type: 'BOOLEAN' },
    ENTERPRISE_FLAG10: { indexes: [450], type: 'BOOLEAN' },
    ENTERPRISE_FLAG11: { indexes: [451], type: 'BOOLEAN' },
    ENTERPRISE_FLAG12: { indexes: [452], type: 'BOOLEAN' },
    ENTERPRISE_FLAG13: { indexes: [453], type: 'BOOLEAN' },
    ENTERPRISE_FLAG14: { indexes: [454], type: 'BOOLEAN' },
    ENTERPRISE_FLAG15: { indexes: [455], type: 'BOOLEAN' },
    ENTERPRISE_FLAG16: { indexes: [456], type: 'BOOLEAN' },
    ENTERPRISE_FLAG17: { indexes: [457], type: 'BOOLEAN' },
    ENTERPRISE_FLAG18: { indexes: [458], type: 'BOOLEAN' },
    ENTERPRISE_FLAG19: { indexes: [459], type: 'BOOLEAN' },
    ENTERPRISE_FLAG20: { indexes: [460], type: 'BOOLEAN' },
    ENTERPRISE_NUMBER1: { indexes: [461], type: 'NUMERIC' },
    ENTERPRISE_NUMBER2: { indexes: [462], type: 'NUMERIC' },
    ENTERPRISE_NUMBER3: { indexes: [463], type: 'NUMERIC' },
    ENTERPRISE_NUMBER4: { indexes: [464], type: 'NUMERIC' },
    ENTERPRISE_NUMBER5: { indexes: [465], type: 'NUMERIC' },
    ENTERPRISE_NUMBER6: { indexes: [466], type: 'NUMERIC' },
    ENTERPRISE_NUMBER7: { indexes: [467], type: 'NUMERIC' },
    ENTERPRISE_NUMBER8: { indexes: [468], type: 'NUMERIC' },
    ENTERPRISE_NUMBER9: { indexes: [469], type: 'NUMERIC' },
    ENTERPRISE_NUMBER10: { indexes: [470], type: 'NUMERIC' },
    ENTERPRISE_NUMBER11: { indexes: [471], type: 'NUMERIC' },
    ENTERPRISE_NUMBER12: { indexes: [472], type: 'NUMERIC' },
    ENTERPRISE_NUMBER13: { indexes: [473], type: 'NUMERIC' },
    ENTERPRISE_NUMBER14: { indexes: [474], type: 'NUMERIC' },
    ENTERPRISE_NUMBER15: { indexes: [475], type: 'NUMERIC' },
    ENTERPRISE_NUMBER16: { indexes: [476], type: 'NUMERIC' },
    ENTERPRISE_NUMBER17: { indexes: [477], type: 'NUMERIC' },
    ENTERPRISE_NUMBER18: { indexes: [478], type: 'NUMERIC' },
    ENTERPRISE_NUMBER19: { indexes: [479], type: 'NUMERIC' },
    ENTERPRISE_NUMBER20: { indexes: [480], type: 'NUMERIC' },
    ENTERPRISE_NUMBER21: { indexes: [481], type: 'NUMERIC' },
    ENTERPRISE_NUMBER22: { indexes: [482], type: 'NUMERIC' },
    ENTERPRISE_NUMBER23: { indexes: [483], type: 'NUMERIC' },
    ENTERPRISE_NUMBER24: { indexes: [484], type: 'NUMERIC' },
    ENTERPRISE_NUMBER25: { indexes: [485], type: 'NUMERIC' },
    ENTERPRISE_NUMBER26: { indexes: [486], type: 'NUMERIC' },
    ENTERPRISE_NUMBER27: { indexes: [487], type: 'NUMERIC' },
    ENTERPRISE_NUMBER28: { indexes: [488], type: 'NUMERIC' },
    ENTERPRISE_NUMBER29: { indexes: [489], type: 'NUMERIC' },
    ENTERPRISE_NUMBER30: { indexes: [490], type: 'NUMERIC' },
    ENTERPRISE_NUMBER31: { indexes: [491], type: 'NUMERIC' },
    ENTERPRISE_NUMBER32: { indexes: [492], type: 'NUMERIC' },
    ENTERPRISE_NUMBER33: { indexes: [493], type: 'NUMERIC' },
    ENTERPRISE_NUMBER34: { indexes: [494], type: 'NUMERIC' },
    ENTERPRISE_NUMBER35: { indexes: [495], type: 'NUMERIC' },
    ENTERPRISE_NUMBER36: { indexes: [496], type: 'NUMERIC' },
    ENTERPRISE_NUMBER37: { indexes: [497], type: 'NUMERIC' },
    ENTERPRISE_NUMBER38: { indexes: [498], type: 'NUMERIC' },
    ENTERPRISE_NUMBER39: { indexes: [499], type: 'NUMERIC' },
    ENTERPRISE_NUMBER40: { indexes: [500], type: 'NUMERIC' },
    ENTERPRISE_TEXT1: { indexes: [501], type: 'STRING' },
    ENTERPRISE_TEXT2: { indexes: [502], type: 'STRING' },
    ENTERPRISE_TEXT3: { indexes: [503], type: 'STRING' },
    ENTERPRISE_TEXT4: { indexes: [504], type: 'STRING' },
    ENTERPRISE_TEXT5: { indexes: [505], type: 'STRING' },
    ENTERPRISE_TEXT6: { indexes: [506], type: 'STRING' },
    ENTERPRISE_TEXT7: { indexes: [507], type: 'STRING' },
    ENTERPRISE_TEXT8: { indexes: [508], type: 'STRING' },
    ENTERPRISE_TEXT9: { indexes: [509], type: 'STRING' },
    ENTERPRISE_TEXT10: { indexes: [510], type: 'STRING' },
    ENTERPRISE_TEXT11: { indexes: [511], type: 'STRING' },
    ENTERPRISE_TEXT12: { indexes: [512], type: 'STRING' },
    ENTERPRISE_TEXT13: { indexes: [513], type: 'STRING' },
    ENTERPRISE_TEXT14: { indexes: [514], type: 'STRING' },
    ENTERPRISE_TEXT15: { indexes: [515], type: 'STRING' },
    ENTERPRISE_TEXT16: { indexes: [516], type: 'STRING' },
    ENTERPRISE_TEXT17: { indexes: [517], type: 'STRING' },
    ENTERPRISE_TEXT18: { indexes: [518], type: 'STRING' },
    ENTERPRISE_TEXT19: { indexes: [519], type: 'STRING' },
    ENTERPRISE_TEXT20: { indexes: [520], type: 'STRING' },
    ENTERPRISE_TEXT21: { indexes: [521], type: 'STRING' },
    ENTERPRISE_TEXT22: { indexes: [522], type: 'STRING' },
    ENTERPRISE_TEXT23: { indexes: [523], type: 'STRING' },
    ENTERPRISE_TEXT24: { indexes: [524], type: 'STRING' },
    ENTERPRISE_TEXT25: { indexes: [525], type: 'STRING' },
    ENTERPRISE_TEXT26: { indexes: [526], type: 'STRING' },
    ENTERPRISE_TEXT27: { indexes: [527], type: 'STRING' },
    ENTERPRISE_TEXT28: { indexes: [528], type: 'STRING' },
    ENTERPRISE_TEXT29: { indexes: [529], type: 'STRING' },
    ENTERPRISE_TEXT30: { indexes: [530], type: 'STRING' },
    ENTERPRISE_TEXT31: { indexes: [531], type: 'STRING' },
    ENTERPRISE_TEXT32: { indexes: [532], type: 'STRING' },
    ENTERPRISE_TEXT33: { indexes: [533], type: 'STRING' },
    ENTERPRISE_TEXT34: { indexes: [534], type: 'STRING' },
    ENTERPRISE_TEXT35: { indexes: [535], type: 'STRING' },
    ENTERPRISE_TEXT36: { indexes: [536], type: 'STRING' },
    ENTERPRISE_TEXT37: { indexes: [537], type: 'STRING' },
    ENTERPRISE_TEXT38: { indexes: [538], type: 'STRING' },
    ENTERPRISE_TEXT39: { indexes: [539], type: 'STRING' },
    ENTERPRISE_TEXT40: { indexes: [540], type: 'STRING' },
  },
  relation: {
    TASK1: { indexes: [6], type: 'INTEGER' },
    TASK2: { indexes: [7], type: 'INTEGER' },
    UNIQUE_ID: { indexes: [9], type: 'INTEGER' },
  },
};

// CUSTOM_FIELDS: local custom fields, in the order the reader returns them.
const CUSTOM_FIELDS = [
  'TEXT1', 'TEXT2', 'TEXT3', 'TEXT4', 'TEXT5', 'TEXT6', 'TEXT7', 'TEXT8',
  'TEXT9', 'TEXT10', 'TEXT11', 'TEXT12', 'TEXT13', 'TEXT14', 'TEXT15', 'TEXT16',
  'TEXT17', 'TEXT18', 'TEXT19', 'TEXT20', 'TEXT21', 'TEXT22', 'TEXT23', 'TEXT24',
  'TEXT25', 'TEXT26', 'TEXT27', 'TEXT28', 'TEXT29', 'TEXT30', 'NUMBER1', 'NUMBER2',
  'NUMBER3', 'NUMBER4', 'NUMBER5', 'NUMBER6', 'NUMBER7', 'NUMBER8', 'NUMBER9', 'NUMBER10',
  'NUMBER11', 'NUMBER12', 'NUMBER13', 'NUMBER14', 'NUMBER15', 'NUMBER16', 'NUMBER17', 'NUMBER18',
  'NUMBER19', 'NUMBER20', 'COST1', 'COST2', 'COST3', 'COST4', 'COST5', 'COST6',
  'COST7', 'COST8', 'COST9', 'COST10', 'DATE1', 'DATE2', 'DATE3', 'DATE4',
  'DATE5', 'DATE6', 'DATE7', 'DATE8', 'DATE9', 'DATE10', 'START1', 'START2',
  'START3', 'START4', 'START5', 'START6', 'START7', 'START8', 'START9', 'START10',
  'FINISH1', 'FINISH2', 'FINISH3', 'FINISH4', 'FINISH5', 'FINISH6', 'FINISH7', 'FINISH8',
  'FINISH9', 'FINISH10', 'DURATION1', 'DURATION2', 'DURATION3', 'DURATION4', 'DURATION5', 'DURATION6',
  'DURATION7', 'DURATION8', 'DURATION9', 'DURATION10', 'FLAG1', 'FLAG2', 'FLAG3', 'FLAG4',
  'FLAG5', 'FLAG6', 'FLAG7', 'FLAG8', 'FLAG9', 'FLAG10', 'FLAG11', 'FLAG12',
  'FLAG13', 'FLAG14', 'FLAG15', 'FLAG16', 'FLAG17', 'FLAG18', 'FLAG19', 'FLAG20',
];

// ENTERPRISE_FIELDS: fixed-name enterprise fields, in the order the reader returns them.
const ENTERPRISE_FIELDS = [
  'ENTERPRISE_TEXT1', 'ENTERPRISE_TEXT2', 'ENTERPRISE_TEXT3', 'ENTERPRISE_TEXT4', 'ENTERPRISE_TEXT5', 'ENTERPRISE_TEXT6', 'ENTERPRISE_TEXT7', 'ENTERPRISE_TEXT8',
  'ENTERPRISE_TEXT9', 'ENTERPRISE_TEXT10', 'ENTERPRISE_TEXT11', 'ENTERPRISE_TEXT12', 'ENTERPRISE_TEXT13', 'ENTERPRISE_TEXT14', 'ENTERPRISE_TEXT15', 'ENTERPRISE_TEXT16',
  'ENTERPRISE_TEXT17', 'ENTERPRISE_TEXT18', 'ENTERPRISE_TEXT19', 'ENTERPRISE_TEXT20', 'ENTERPRISE_TEXT21', 'ENTERPRISE_TEXT22', 'ENTERPRISE_TEXT23', 'ENTERPRISE_TEXT24',
  'ENTERPRISE_TEXT25', 'ENTERPRISE_TEXT26', 'ENTERPRISE_TEXT27', 'ENTERPRISE_TEXT28', 'ENTERPRISE_TEXT29', 'ENTERPRISE_TEXT30', 'ENTERPRISE_TEXT31', 'ENTERPRISE_TEXT32',
  'ENTERPRISE_TEXT33', 'ENTERPRISE_TEXT34', 'ENTERPRISE_TEXT35', 'ENTERPRISE_TEXT36', 'ENTERPRISE_TEXT37', 'ENTERPRISE_TEXT38', 'ENTERPRISE_TEXT39', 'ENTERPRISE_TEXT40',
  'ENTERPRISE_NUMBER1', 'ENTERPRISE_NUMBER2', 'ENTERPRISE_NUMBER3', 'ENTERPRISE_NUMBER4', 'ENTERPRISE_NUMBER5', 'ENTERPRISE_NUMBER6', 'ENTERPRISE_NUMBER7', 'ENTERPRISE_NUMBER8',
  'ENTERPRISE_NUMBER9', 'ENTERPRISE_NUMBER10', 'ENTERPRISE_NUMBER11', 'ENTERPRISE_NUMBER12', 'ENTERPRISE_NUMBER13', 'ENTERPRISE_NUMBER14', 'ENTERPRISE_NUMBER15', 'ENTERPRISE_NUMBER16',
  'ENTERPRISE_NUMBER17', 'ENTERPRISE_NUMBER18', 'ENTERPRISE_NUMBER19', 'ENTERPRISE_NUMBER20', 'ENTERPRISE_NUMBER21', 'ENTERPRISE_NUMBER22', 'ENTERPRISE_NUMBER23', 'ENTERPRISE_NUMBER24',
  'ENTERPRISE_NUMBER25', 'ENTERPRISE_NUMBER26', 'ENTERPRISE_NUMBER27', 'ENTERPRISE_NUMBER28', 'ENTERPRISE_NUMBER29', 'ENTERPRISE_NUMBER30', 'ENTERPRISE_NUMBER31', 'ENTERPRISE_NUMBER32',
  'ENTERPRISE_NUMBER33', 'ENTERPRISE_NUMBER34', 'ENTERPRISE_NUMBER35', 'ENTERPRISE_NUMBER36', 'ENTERPRISE_NUMBER37', 'ENTERPRISE_NUMBER38', 'ENTERPRISE_NUMBER39', 'ENTERPRISE_NUMBER40',
  'ENTERPRISE_COST1', 'ENTERPRISE_COST2', 'ENTERPRISE_COST3', 'ENTERPRISE_COST4', 'ENTERPRISE_COST5', 'ENTERPRISE_COST6', 'ENTERPRISE_COST7', 'ENTERPRISE_COST8',
  'ENTERPRISE_COST9', 'ENTERPRISE_COST10', 'ENTERPRISE_DATE1', 'ENTERPRISE_DATE2', 'ENTERPRISE_DATE3', 'ENTERPRISE_DATE4', 'ENTERPRISE_DATE5', 'ENTERPRISE_DATE6',
  'ENTERPRISE_DATE7', 'ENTERPRISE_DATE8', 'ENTERPRISE_DATE9', 'ENTERPRISE_DATE10', 'ENTERPRISE_DATE11', 'ENTERPRISE_DATE12', 'ENTERPRISE_DATE13', 'ENTERPRISE_DATE14',
  'ENTERPRISE_DATE15', 'ENTERPRISE_DATE16', 'ENTERPRISE_DATE17', 'ENTERPRISE_DATE18', 'ENTERPRISE_DATE19', 'ENTERPRISE_DATE20', 'ENTERPRISE_DATE21', 'ENTERPRISE_DATE22',
  'ENTERPRISE_DATE23', 'ENTERPRISE_DATE24', 'ENTERPRISE_DATE25', 'ENTERPRISE_DATE26', 'ENTERPRISE_DATE27', 'ENTERPRISE_DATE28', 'ENTERPRISE_DATE29', 'ENTERPRISE_DATE30',
  'ENTERPRISE_DURATION1', 'ENTERPRISE_DURATION2', 'ENTERPRISE_DURATION3', 'ENTERPRISE_DURATION4', 'ENTERPRISE_DURATION5', 'ENTERPRISE_DURATION6', 'ENTERPRISE_DURATION7', 'ENTERPRISE_DURATION8',
  'ENTERPRISE_DURATION9', 'ENTERPRISE_DURATION10', 'ENTERPRISE_FLAG1', 'ENTERPRISE_FLAG2', 'ENTERPRISE_FLAG3', 'ENTERPRISE_FLAG4', 'ENTERPRISE_FLAG5', 'ENTERPRISE_FLAG6',
  'ENTERPRISE_FLAG7', 'ENTERPRISE_FLAG8', 'ENTERPRISE_FLAG9', 'ENTERPRISE_FLAG10', 'ENTERPRISE_FLAG11', 'ENTERPRISE_FLAG12', 'ENTERPRISE_FLAG13', 'ENTERPRISE_FLAG14',
  'ENTERPRISE_FLAG15', 'ENTERPRISE_FLAG16', 'ENTERPRISE_FLAG17', 'ENTERPRISE_FLAG18', 'ENTERPRISE_FLAG19', 'ENTERPRISE_FLAG20',
];

// ASSIGNMENT_ALTERNATE_KEYS: fallback keys in assignment var data.
const ASSIGNMENT_ALTERNATE_KEYS = {
  FLAG1: 0x400a,
  FLAG2: 0x400b,
  FLAG3: 0x400c,
  FLAG4: 0x400d,
  FLAG5: 0x400e,
  FLAG6: 0x400f,
  FLAG7: 0x4010,
  FLAG8: 0x4011,
  FLAG9: 0x4012,
  FLAG10: 0x4013,
  FLAG11: 0x4014,
  FLAG12: 0x4015,
  FLAG13: 0x4016,
  FLAG14: 0x4017,
  FLAG15: 0x4018,
  FLAG16: 0x4019,
  FLAG17: 0x401a,
  FLAG18: 0x401b,
  FLAG19: 0x401c,
  FLAG20: 0x401d,
  COST1: 0x401e,
  COST2: 0x401f,
  COST3: 0x4020,
  COST4: 0x4021,
  COST5: 0x4022,
  COST6: 0x4023,
  COST7: 0x4024,
  COST8: 0x4025,
  COST9: 0x4026,
  COST10: 0x4027,
  DURATION1: 0x4028,
  DURATION2: 0x4029,
  DURATION3: 0x402a,
  DURATION4: 0x402b,
  DURATION5: 0x402c,
  DURATION6: 0x402d,
  DURATION7: 0x402e,
  DURATION8: 0x402f,
  DURATION9: 0x4030,
  DURATION10: 0x4031,
  FINISH1: 0x4032,
  FINISH2: 0x4033,
  FINISH3: 0x4034,
  FINISH4: 0x4035,
  FINISH5: 0x4036,
  FINISH6: 0x4037,
  FINISH7: 0x4038,
  FINISH8: 0x4039,
  FINISH9: 0x403a,
  FINISH10: 0x403b,
  NUMBER1: 0x403c,
  NUMBER2: 0x403d,
  NUMBER3: 0x403e,
  NUMBER4: 0x403f,
  NUMBER5: 0x4040,
  NUMBER6: 0x4041,
  NUMBER7: 0x4042,
  NUMBER8: 0x4043,
  NUMBER9: 0x4044,
  NUMBER10: 0x4045,
  NUMBER11: 0x4046,
  NUMBER12: 0x4047,
  NUMBER13: 0x4048,
  NUMBER14: 0x4049,
  NUMBER15: 0x404a,
  NUMBER16: 0x404b,
  NUMBER17: 0x404c,
  NUMBER18: 0x404d,
  NUMBER19: 0x404e,
  NUMBER20: 0x404f,
  START1: 0x405a,
  START2: 0x405b,
  START3: 0x405c,
  START4: 0x405d,
  START5: 0x405e,
  START6: 0x405f,
  START7: 0x4060,
  START8: 0x4061,
  START9: 0x4062,
  START10: 0x4063,
  TEXT1: 0x4064,
  TEXT2: 0x4065,
  TEXT3: 0x4066,
  TEXT4: 0x4067,
  TEXT5: 0x4068,
  TEXT6: 0x4069,
  TEXT7: 0x406a,
  TEXT8: 0x406b,
  TEXT9: 0x406c,
  TEXT10: 0x406d,
  TEXT11: 0x406e,
  TEXT12: 0x406f,
  TEXT13: 0x4070,
  TEXT14: 0x4071,
  TEXT15: 0x4072,
  TEXT16: 0x4073,
  TEXT17: 0x4074,
  TEXT18: 0x4075,
  TEXT19: 0x4076,
  TEXT20: 0x4077,
  TEXT21: 0x4078,
  TEXT22: 0x4079,
  TEXT23: 0x407a,
  TEXT24: 0x407b,
  TEXT25: 0x407c,
  TEXT26: 0x407d,
  TEXT27: 0x407e,
  TEXT28: 0x407f,
  TEXT29: 0x4080,
  TEXT30: 0x4081,
};


// --- src/mpp/units.js ---
// Time units and duration conversion (stored in tenths of a minute).
// Ported from MPXJ (MPPUtility.getDurationTimeUnits, getAdjustedDuration, getDuration), LGPL-2.1.

// Same order as the MPXJ TimeUnit enum, needed for TimeUnit.getInstance(n).
const TIME_UNITS = [
  'MINUTES', 'HOURS', 'DAYS', 'WEEKS', 'MONTHS', 'PERCENT', 'YEARS',
  'ELAPSED_MINUTES', 'ELAPSED_HOURS', 'ELAPSED_DAYS', 'ELAPSED_WEEKS', 'ELAPSED_MONTHS', 'ELAPSED_YEARS', 'ELAPSED_PERCENT',
];

const DURATION_UNIT_CODES = {
  3: 'MINUTES', 4: 'ELAPSED_MINUTES', 5: 'HOURS', 6: 'ELAPSED_HOURS', 7: 'DAYS', 8: 'ELAPSED_DAYS',
  9: 'WEEKS', 10: 'ELAPSED_WEEKS', 11: 'MONTHS', 12: 'ELAPSED_MONTHS', 19: 'PERCENT', 20: 'ELAPSED_PERCENT',
};

function durationTimeUnits(type, projectDefault = null) {
  const code = type & 0x1f;
  if (code === 21) return projectDefault ?? 'DAYS';
  return DURATION_UNIT_CODES[code] ?? 'DAYS';
}

// "Raw" duration in tenths of a minute with fixed divisors (8-hour day).
function rawDuration(value, units) {
  const divisor = {
    MINUTES: 10, ELAPSED_MINUTES: 10, HOURS: 600, ELAPSED_HOURS: 600, DAYS: 4800, ELAPSED_DAYS: 14400,
    WEEKS: 24000, ELAPSED_WEEKS: 100800, MONTHS: 96000, ELAPSED_MONTHS: 432000,
  }[units];
  return { value: divisor ? value / divisor : value, units };
}

// Duration using the project calendar (minutes per day/week, days per month).
// calendar: { minutesPerDay, minutesPerWeek, daysPerMonth }.
function adjustedDuration(calendar, value, units) {
  if (value === -1) return null;
  const ratio = (units, per) => ({ value: per !== 0 ? value / per : 0, units });
  switch (units) {
    case 'DAYS': return ratio(units, calendar.minutesPerDay * 10);
    case 'ELAPSED_DAYS': return { value: value / (24 * 600), units };
    case 'WEEKS': return ratio(units, calendar.minutesPerWeek * 10);
    case 'ELAPSED_WEEKS': return { value: value / (60 * 24 * 7 * 10), units };
    case 'MONTHS': return ratio(units, calendar.minutesPerDay * calendar.daysPerMonth * 10);
    case 'ELAPSED_MONTHS': return { value: value / (60 * 24 * 30 * 10), units };
    default: return rawDuration(value, units);
  }
}


// --- src/mpp/fieldmap.js ---
// Field map: where each field lives (fixed block + offset, or var data + key)
// and how values are decoded. Ported from MPXJ (FieldMap, FieldMap14, FieldTypeHelper), LGPL-2.1.

const CLASS_BASE = { task: 0x0b400000, resource: 0x0c400000, assignment: 0x0f400000, relation: 0x0d400000 };
const CLASS_BY_PREFIX = new Map(Object.entries(CLASS_BASE).map(([cls, base]) => [base, cls]));

// Duration field -> field holding its units (TaskField/ResourceField/AssignmentField.getUnitsType in MPXJ).
const UNITS_FIELD = {
  task: { SCHEDULED_DURATION: 'ACTUAL_DURATION_UNITS', DURATION: 'ACTUAL_DURATION_UNITS', MANUAL_DURATION: 'MANUAL_DURATION_UNITS', BASELINE_ESTIMATED_DURATION: 'BASELINE_DURATION_UNITS' },
  resource: {},
  assignment: {},
};
for (const name of CUSTOM_FIELDS.filter(f => f.startsWith('DURATION'))) {
  for (const cls of ['task', 'resource', 'assignment']) UNITS_FIELD[cls][name] = `${name}_UNITS`;
}
// Assignment enterprise durations have no units field (AssignmentField.ENTERPRISE_DURATIONn).
for (const name of ENTERPRISE_FIELDS.filter(f => f.startsWith('ENTERPRISE_DURATION'))) {
  for (const cls of ['task', 'resource']) UNITS_FIELD[cls][name] = `${name}_UNITS`;
}

// Bytes used in the fixed block per data type (FieldMap.getFixedDataFieldSize), for enterprise fields.
const TYPE_SIZE = { DATE: 4, INTEGER: 4, DURATION: 4, CURRENCY: 8, UNITS: 8, RATE: 8, WORK: 8, BOOLEAN: 2, SHORT: 2 };

// Field index -> name, only for the fields the reader uses.
const NAME_BY_INDEX = {};
for (const [cls, fields] of Object.entries(FIELDS)) {
  NAME_BY_INDEX[cls] = new Map();
  for (const [name, { indexes }] of Object.entries(fields)) for (const i of indexes) NAME_BY_INDEX[cls].set(i, name);
}

// enterpriseTypes: enterprise field ID -> data type (from the definitions in Props).
function fieldSize(fieldId, enterpriseTypes) {
  const cls = CLASS_BY_PREFIX.get((fieldId & 0xffff0000) | 0);
  const index = fieldId & 0xffff;
  if (!cls) return 0;
  // Enterprise fields (bit 0x8000): size depends on the type defined in the file; 0 if undefined.
  if ((index & 0x8000) !== 0) return TYPE_SIZE[enterpriseTypes.get(fieldId)] ?? 0;
  const code = FIELD_SIZES[cls][index];
  return code === 'g' ? 16 : Number(code ?? 0);
}

// Name of the `cls` field with that ID (null if another class, enterprise, or unused).
function fieldName(cls, fieldId) {
  if (((fieldId & 0xffff0000) | 0) !== CLASS_BASE[cls]) return null;
  const index = fieldId & 0xffff;
  if ((index & 0x8000) !== 0) return null;
  return NAME_BY_INDEX[cls].get(index) ?? null;
}

// Internal name of an org-defined enterprise field (bit 0x8000), same as MPXJ:
// "ENTERPRISE_CUSTOM_FIELD" + (index & 0xFFF) + 1. Null if another class or not enterprise.
function enterpriseFieldName(cls, fieldId) {
  if (((fieldId & 0xffff0000) | 0) !== CLASS_BASE[cls] || (fieldId & 0x8000) === 0) return null;
  return `ENTERPRISE_CUSTOM_FIELD${(fieldId & 0xfff) + 1}`;
}

// Field map layout in Props: 28-byte entries. Enterprise fields (bit 0x8000) come in with their type.
function createFieldMap(data, cls, enterpriseTypes = new Map()) {
  const items = new Map();
  const maxFixedDataSize = [0, 0];
  let lastDataBlockOffset = 0;
  let dataBlockIndex = 0;

  for (let index = 0; index + 28 <= data.length; index += 28) {
    const mask = getInt(data, index);
    const dataBlockOffset = getShort(data, index + 4);
    const fieldId = getInt(data, index + 12);
    const category = getShort(data, index + 20);
    const varDataKey = fieldId & 0xffff;

    let location;
    let metaBlock = 0;
    if (category === 0x0b) {
      location = 'META_DATA';
    } else if (category === 0x64) {
      location = 'META_DATA';
      metaBlock = 1;
    } else if (dataBlockOffset !== 65535) {
      location = 'FIXED_DATA';
      if (dataBlockOffset < lastDataBlockOffset) dataBlockIndex++;
      lastDataBlockOffset = dataBlockOffset;
      const size = fieldSize(fieldId, enterpriseTypes);
      if (dataBlockOffset + size > maxFixedDataSize[dataBlockIndex]) maxFixedDataSize[dataBlockIndex] = dataBlockOffset + size;
    } else {
      location = varDataKey !== 0 ? 'VAR_DATA' : 'UNKNOWN';
    }

    const enterprise = enterpriseFieldName(cls, fieldId);
    const name = enterprise ?? fieldName(cls, fieldId);
    const type = enterprise ? enterpriseTypes.get(fieldId) ?? 'CUSTOM' : undefined;
    // Several indexes can point to the same field: the last entry wins, as in MPXJ.
    if (name) items.set(name, { name, type, location, blockIndex: dataBlockIndex, offset: dataBlockOffset, varDataKey, mask, metaBlock });
  }

  return new FieldMap(cls, items, maxFixedDataSize);
}

// Var-data-only map with known keys (FieldMap.createVarDataFieldMap), e.g. the assignment
// fallback keys.
function createVarDataFieldMap(cls, keys) {
  const items = new Map();
  for (const [name, varDataKey] of Object.entries(keys)) {
    items.set(name, { name, location: 'VAR_DATA', blockIndex: 0, offset: 0, varDataKey, mask: 0, metaBlock: 0 });
  }
  return new FieldMap(cls, items, [0, 0]);
}

// Enterprise field map (FieldMap.createEnterpriseCustomFieldMap): list of 4-byte IDs after a 4-byte
// header; each field of the class is in var data under key ID & 0xFFFF.
function createEnterpriseFieldMap(data, cls, enterpriseTypes) {
  const items = new Map();
  for (let index = 4; data && index + 4 <= data.length; index += 4) {
    const fieldId = getInt(data, index);
    const name = enterpriseFieldName(cls, fieldId);
    if (!name) continue;
    const type = enterpriseTypes.get(fieldId) ?? 'CUSTOM';
    items.set(name, { name, type, location: 'VAR_DATA', blockIndex: 0, offset: 0, varDataKey: fieldId & 0xffff, mask: 0, metaBlock: 0 });
  }
  return new FieldMap(cls, items, [0, 0]);
}

class FieldMap {
  // calendar: { minutesPerDay, minutesPerWeek, daysPerMonth, defaultDurationUnits }
  constructor(cls, items, maxFixedDataSize) {
    this.cls = cls;
    this.items = items;
    this.maxFixedDataSize = maxFixedDataSize;
  }

  has(name) {
    return this.items.has(name);
  }

  // Org-defined enterprise field names present in the map, by index.
  enterpriseNames() {
    return [...this.items.keys()].filter(n => n.startsWith('ENTERPRISE_CUSTOM_FIELD'))
      .sort((a, b) => Number(a.slice(23)) - Number(b.slice(23)));
  }

  fixedDataOffset(name) {
    const item = this.items.get(name);
    return item ? item.offset : -1;
  }

  varDataKey(name) {
    return this.items.get(name)?.varDataKey ?? null;
  }

  // Reads a field value for the item with unique ID `id`.
  // fixedData: array of fixed blocks (e.g. [data, data2]); varData: VarData.
  read(name, id, fixedData, varData, calendar) {
    const item = this.items.get(name);
    if (!item) return null;
    const type = item.type ?? FIELDS[this.cls][name].type;
    if (item.location === 'FIXED_DATA') return this.#readFixed(item, type, id, fixedData, varData, calendar);
    if (item.location === 'VAR_DATA') return this.#readVar(item, type, id, fixedData, varData, calendar);
    return null;
  }

  #units(name, id, fixedData, varData, calendar) {
    const unitsField = UNITS_FIELD[this.cls]?.[name];
    return unitsField ? this.read(unitsField, id, fixedData, varData, calendar) : null;
  }

  #readFixed(item, type, id, fixedData, varData, calendar) {
    if (item.blockIndex >= fixedData.length) return null;
    const data = fixedData[item.blockIndex];
    const at = item.offset;
    if (!data || at >= data.length) return null;
    switch (type) {
      case 'DATE': return getTimestamp(data, at);
      case 'INTEGER': return getInt(data, at);
      case 'DURATION': {
        const units = this.#units(item.name, id, fixedData, varData, calendar) ?? calendar.defaultDurationUnits;
        return adjustedDuration(calendar, getInt(data, at), units);
      }
      case 'TIME_UNITS': return durationTimeUnits(getShort(data, at), calendar.defaultDurationUnits);
      case 'CONSTRAINT':
      case 'SHORT': return getShort(data, at);
      // TASK_MODE and RESOURCE_TYPE don't come from the map (null in MPXJ): they come from the flag bits.
      case 'PERCENTAGE': {
        const value = getShort(data, at);
        return value >= 0 && value <= 100 ? value : null;
      }
      case 'BOOLEAN': return getShort(data, at) !== 0;
      case 'CURRENCY':
      case 'UNITS': {
        const amount = getDouble(data, at);
        return (Math.abs(amount) < 0.1 ? 0 : amount) / 100;
      }
      case 'RATE': return { amount: getDouble(data, at), units: 'HOURS' };
      case 'WORK': {
        const duration = getDouble(data, at);
        return { value: (Math.abs(duration) < 1000 ? 0 : duration) / 60000, units: 'HOURS' };
      }
      case 'RATE_UNITS': return TIME_UNITS[getShort(data, at) - 1] ?? 'DAYS';
      default: return null;
    }
  }

  #readVar(item, type, id, fixedData, varData, calendar) {
    const key = item.varDataKey;
    switch (type) {
      case 'STRING': {
        // Lookup values of a custom field aren't supported yet: treated as missing.
        const flag = varData.getShort(id, key);
        if (flag === 0x0701 || flag === 0x0401) return null;
        return varData.getUnicodeString(id, key);
      }
      case 'DURATION': {
        const units = this.#units(item.name, id, fixedData, varData, calendar) ?? 'HOURS';
        // 512 bytes = free text (MPXJ returns a string), can't be shown as a duration.
        const data = varData.getByteArray(id, key);
        if (!data || data.length === 512 || data.length < 4) return null;
        return adjustedDuration(calendar, getInt(data, 0), units);
      }
      case 'TIME_UNITS': return durationTimeUnits(varData.getShort(id, key), calendar.defaultDurationUnits);
      case 'CURRENCY': {
        const amount = varData.getDouble(id, key);
        return (Math.abs(amount) < 0.1 ? 0 : amount) / 100;
      }
      case 'NUMERIC': {
        // Lookup values aren't supported: treated as missing (DoubleVarDataFieldReader).
        const flag = varData.getShort(id, key);
        if (flag === 0x0701 || flag === 0x0401) return null;
        return varData.getDouble(id, key);
      }
      case 'INTEGER': return varData.getInt(id, key);
      case 'PERCENTAGE':
      case 'SHORT': return varData.getShort(id, key);
      case 'BOOLEAN': return varData.getShort(id, key) !== 0;
      case 'BINARY': return varData.getByteArray(id, key);
      case 'RATE_UNITS': return TIME_UNITS[varData.getShort(id, key) - 1] ?? 'DAYS';
      case 'DATE': {
        // Same as TimestampVarDataFieldReader: lookup values (date-only or by ID) aren't supported,
        // 512-byte text can't be a date (null), anything else is date + time.
        const data = varData.getByteArray(id, key);
        if (!data) return null;
        const flag = varData.getShort(id, key);
        if (flag === 0x0701 || flag === 0x0401) return data.length === 4 ? getDate(data, 2) : null;
        if (data.length === 512) return null;
        return data.length >= 4 ? getTimestamp(data, 0) : null;
      }
      default: return null;
    }
  }
}


// --- src/mpp/blocks.js ---
// MPP table blocks: FixedMeta/FixedData (fixed-size records) and VarMeta/Var2Data
// (variable-length values keyed by unique ID and field key).
// Ported from MPXJ (FixedMeta, FixedData, VarMeta12, AbstractVarMeta, Var2Data), LGPL-2.1.

const MAGIC = 0xfadfadba | 0;
const FIXED_META_HEADER = 16;

// itemSize: a number, or (fileSize, itemCount) => number.
function readFixedMeta(data, itemSize) {
  if (!data || data.length < FIXED_META_HEADER || getInt(data, 0) !== MAGIC) {
    throw new MppError('corrupt', 'The Project file is damaged (invalid data block).');
  }
  const itemCount = getInt(data, 8);
  const size = typeof itemSize === 'function' ? itemSize(data.length, itemCount) : itemSize;
  const adjustedItemCount = Math.floor((data.length - FIXED_META_HEADER) / size);
  const items = [];
  for (let i = 0; i < adjustedItemCount; i++) {
    const start = FIXED_META_HEADER + i * size;
    items.push(data.subarray(start, start + size));
  }
  return { itemCount, adjustedItemCount, items };
}

// Picks the FixedMeta item size by checking it against another block (e.g. Fixed2Meta).
function itemSizeMatching(otherFixedData, ...itemSizes) {
  return (fileSize, itemCount) => {
    let itemSize = itemSizes[0];
    const available = fileSize - FIXED_META_HEADER;
    let distance = -Infinity;
    for (const test of itemSizes) {
      if (available % test === 0) {
        if (available / test === otherFixedData.items.length) {
          itemSize = test;
          break;
        }
        const testDistance = itemCount * test - available;
        if (testDistance <= 0 && testDistance > distance) {
          itemSize = test;
          distance = testDistance;
        }
      }
    }
    return itemSize;
  };
}

// FixedData driven by FixedMeta: each item runs from its offset to the next one.
function readFixedData(meta, buffer, maxExpectedSize = 0, minSize = 0) {
  buffer = buffer ?? new Uint8Array();
  const count = meta.adjustedItemCount;
  const items = new Array(count).fill(null);
  const offsets = new Array(count).fill(0);
  for (let i = 0; i < count; i++) {
    const itemOffset = getInt(meta.items[i], 4);
    if (itemOffset < 0 || itemOffset > buffer.length) continue;
    let itemSize = i + 1 === count ? buffer.length - itemOffset : getInt(meta.items[i + 1], 4) - itemOffset;
    if (itemSize === 0) itemSize = minSize;
    const available = buffer.length - itemOffset;
    if (itemSize < 0 || itemSize > available) itemSize = maxExpectedSize === 0 ? available : Math.min(maxExpectedSize, available);
    if (maxExpectedSize !== 0 && itemSize > maxExpectedSize) itemSize = maxExpectedSize;
    if (itemSize > 0) {
      items[i] = buffer.slice(itemOffset, itemOffset + itemSize);
      offsets[i] = itemOffset;
    }
  }
  return { items, offsets };
}

// FixedData driven by FixedMeta with a fixed item size. Like MPXJ, once the size is cut short
// by missing data it stays that way for the following items.
function readFixedDataWithSize(meta, itemSize, buffer) {
  buffer = buffer ?? new Uint8Array();
  const count = meta.adjustedItemCount;
  const items = new Array(count).fill(null);
  const offsets = new Array(count).fill(0);
  for (let i = 0; i < count; i++) {
    const itemOffset = getInt(meta.items[i], 4);
    if (itemOffset < 0 || itemOffset > buffer.length) continue;
    const available = buffer.length - itemOffset;
    if (itemSize < 0 || itemSize > available) itemSize = available;
    items[i] = buffer.slice(itemOffset, itemOffset + itemSize);
    offsets[i] = itemOffset;
  }
  return { items, offsets };
}

// FixedData without meta: back-to-back items of the same size.
function readFixedBlocks(itemSize, buffer, readRemainderBlock = false) {
  buffer = buffer ?? new Uint8Array();
  let count = Math.floor(buffer.length / itemSize);
  if (readRemainderBlock && buffer.length % itemSize !== 0) count++;
  const items = [];
  const offsets = [];
  for (let i = 0; i < count; i++) {
    const start = i * itemSize;
    offsets.push(start);
    items.push(buffer.slice(start, Math.min(start + itemSize, buffer.length)));
  }
  return { items, offsets };
}

function fixedItem(fixed, index) {
  return index >= 0 && index < fixed.items.length ? fixed.items[index] : null;
}

// VarMeta12: unique ID -> field key -> offset into Var2Data.
function readVarMeta12(data) {
  if (!data || data.length < 24) throw new MppError('corrupt', 'The Project file is damaged (invalid data index).');
  const magic = getInt(data, 0);
  if (magic !== 0 && magic !== MAGIC) throw new MppError('corrupt', 'The Project file is damaged (invalid data index).');
  const itemCount = getInt(data, 8);
  const table = new Map();
  const offsets = [];
  let pos = 24;
  for (let i = 0; i < itemCount; i++) {
    if (data.length - pos < 12) break;
    const uniqueID = getInt(data, pos);
    const offset = getInt(data, pos + 4);
    const type = getShort(data, pos + 8);
    pos += 12;
    if (!table.has(uniqueID)) table.set(uniqueID, new Map());
    table.get(uniqueID).set(type, offset);
    offsets.push(offset);
  }
  // Same as MPXJ: if the data ends early, missing offsets are 0.
  while (offsets.length < itemCount) offsets.push(0);
  offsets.sort((a, b) => a - b);
  return { table, offsets };
}

class VarData {
  constructor(meta, buffer) {
    this.meta = meta;
    this.map = new Map();
    buffer = buffer ?? new Uint8Array();
    for (const itemOffset of meta.offsets) {
      if (itemOffset >= buffer.length || this.map.has(itemOffset)) continue;
      if (itemOffset < 0 || buffer.length - itemOffset < 4) continue;
      const size = getInt(buffer, itemOffset);
      if (size < 0 || size > buffer.length - itemOffset - 4) continue;
      this.map.set(itemOffset, buffer.slice(itemOffset + 4, itemOffset + 4 + size));
    }
  }

  hasUniqueID(id) {
    return this.meta.table.has(id);
  }

  uniqueIDs() {
    return [...this.meta.table.keys()].sort((a, b) => a - b);
  }

  getByteArray(id, type) {
    const offset = this.meta.table.get(id)?.get(type);
    return offset === undefined ? null : this.map.get(offset) ?? null;
  }

  getUnicodeString(id, type) {
    const value = this.getByteArray(id, type);
    return value ? getUnicodeString(value, 0) : null;
  }

  getShort(id, type) {
    const value = this.getByteArray(id, type);
    return value && value.length >= 2 ? getShort(value, 0) : 0;
  }

  getInt(id, type) {
    const value = this.getByteArray(id, type);
    return value && value.length >= 4 ? getInt(value, 0) : 0;
  }

  // Same as Var2Data.getDouble: fewer than 8 bytes or NaN gives 0.
  getDouble(id, type) {
    const value = this.getByteArray(id, type);
    return value && value.length >= 8 ? getDouble(value, 0) : 0;
  }
}


// --- src/mpp/custom-fields.js ---
// Local custom fields (Text1-30, Number1-20, Cost, Date, Start, Finish, Duration, Flag), enterprise fields
// (fixed-name or org-defined), plus their names and types.
// Ported from MPXJ (MPP14Reader flag bits, ResourceAssignmentFactory, CustomFieldReader14,
// PopulatedFields.fieldIsNotDefaultValue, FieldTypeHelper, MPPTaskField), LGPL-2.1.

const CUSTOM_FIELDS_KEY = 71303169;

// [offset, mask] for FLAG1..FLAG20 in the meta data, built from two runs of consecutive bits.
function flagTable(flag10, [offset1to9, mask1], [offset11to20, mask11]) {
  const table = [];
  for (let i = 0; i < 9; i++) table.push([offset1to9, mask1 * 2 ** i]);
  table.push(flag10 ?? [offset1to9, mask1 * 2 ** 9]);
  for (let i = 0; i < 10; i++) table.push([offset11to20, mask11 * 2 ** i]);
  return table;
}

// Custom flag positions moved between Project 2010 and 2013 (2016+ same as 2013).
function customFlagBits(cls, applicationVersion) {
  const recent = (applicationVersion ?? 0) > 14;
  switch (cls) {
    case 'task': return recent ? flagTable(null, [24, 0x2], [33, 0x2]) : flagTable(null, [35, 0x40], [35, 0x40 * 2 ** 10]);
    case 'resource': return recent ? flagTable([19, 0x40], [19, 0x80], [24, 0x80]) : flagTable([28, 0x20], [28, 0x40], [28, 0x8000]);
    case 'assignment': return recent ? flagTable([20, 0x1], [20, 0x2], [25, 0x8]) : flagTable([28, 0x2], [28, 0x4], [28, 0x800]);
    default: return [];
  }
}

// Non-default value (empty, zero, false), same check as MPXJ PopulatedFields.
function isPopulated(value) {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value !== '';
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'object' && 'value' in value) return value.value !== 0;
  return true;
}

// Custom fields of an item that have a value, in CUSTOM_FIELDS order: [{ field, value }].
// read(map, name) reads one field; metaData: item meta data (for flags);
// alternate: fallback map used when the value is missing (assignments only).
function readCustomFields(fieldMap, read, metaData, flagBits, alternate = null) {
  const result = [];
  CUSTOM_FIELDS.forEach(field => {
    let value = fieldMap.has(field) ? read(fieldMap, field) : null;
    if (alternate?.has(field) && (value === null || (field.startsWith('COST') && value === 0))) value = read(alternate, field);
    if (field.startsWith('FLAG') && metaData) {
      const [offset, mask] = flagBits[Number(field.slice(4)) - 1];
      value = (getInt(metaData, offset) & mask) !== 0;
    }
    if (isPopulated(value)) result.push({ field, value });
  });
  return result;
}

// User-given field names (CUSTOM_FIELDS block in Props): field ID -> name.
function readFieldAliases(data) {
  const aliases = new Map();
  if (!data || data.length < 12) return aliases;
  const blockSize = getInt(data, 0);
  const count = getInt(data, 8);
  for (let index = 0, offset = 12; index < count && offset < blockSize && offset + 8 <= data.length; index++, offset += 8) {
    const fieldId = getInt(data, offset);
    const aliasOffset = getInt(data, offset + 4) + 4;
    if (aliasOffset >= 0 && aliasOffset < data.length) {
      const alias = getUnicodeString(data, aliasOffset);
      if (alias !== '') aliases.set(fieldId, alias);
    }
  }
  return aliases;
}

// Data type in enterprise field definitions (EnterpriseCustomFieldDataType); anything else is CUSTOM.
const DEFINITION_TYPES = ['CURRENCY', 'DATE', 'DURATION', 'DATE', 'BOOLEAN', 'NUMERIC', 'DATE', 'STRING'];

// Field definitions (88-byte entries after the names and two unknown blocks): field ID -> type.
function readFieldDefinitions(data) {
  const types = new Map();
  if (!data || data.length < 4) return types;
  let offset = 4 + getInt(data, 0);
  for (let block = 0; block < 2; block++) {
    if (offset + 4 > data.length) return types;
    offset += 4 + getInt(data, offset);
    if (offset > data.length) return types;
  }
  if (offset + 8 > data.length) return types;
  const count = getInt(data, offset);
  offset += 8;
  for (let i = 0; i < count && offset + 88 <= data.length; i++, offset += 88) {
    types.set(getInt(data, offset), DEFINITION_TYPES[getShort(data, offset + 12)] ?? 'CUSTOM');
  }
  return types;
}

// Custom field names and types from the CUSTOM_FIELDS blocks in the task, resource and assignment Props
// (task/resource Props are encrypted like their data, assignment Props are not; same as MPXJ).
// Returns:
// - names: { task: { TEXT1: 'Phase', ENTERPRISE_CUSTOM_FIELD8: 'Code' }, resource: {…}, assignment: {…} };
// - types: org-defined enterprise field types by class (e.g. { task: { ENTERPRISE_CUSTOM_FIELD8: 'NUMERIC' } });
// - enterpriseTypes: field ID -> type, for the field maps.
// Like MPXJ, an enterprise field's type is fixed the first time the field shows up (definition or name).
function readCustomFieldInfo(propsList) {
  const names = { task: {}, resource: {}, assignment: {} };
  const types = { task: {}, resource: {}, assignment: {} };
  const enterpriseTypes = new Map();
  const named = new Set([...CUSTOM_FIELDS, ...ENTERPRISE_FIELDS]);
  const register = (fieldId, type) => {
    if ((fieldId & 0x8000) !== 0 && !enterpriseTypes.has(fieldId)) enterpriseTypes.set(fieldId, type);
  };
  for (const props of propsList) {
    if (!props) continue;
    const data = readProps14(props).getByteArray(CUSTOM_FIELDS_KEY);
    for (const [fieldId, type] of readFieldDefinitions(data)) register(fieldId, type);
    for (const [fieldId, alias] of readFieldAliases(data)) {
      register(fieldId, 'CUSTOM');
      // Any block can hold names of any class: the class comes from the field ID.
      for (const cls of Object.keys(names)) {
        const name = enterpriseFieldName(cls, fieldId) ?? fieldName(cls, fieldId);
        if (name && (named.has(name) || name.startsWith('ENTERPRISE_CUSTOM_FIELD'))) names[cls][name] = alias;
      }
    }
  }
  for (const [fieldId, type] of enterpriseTypes) {
    for (const cls of Object.keys(types)) {
      const name = enterpriseFieldName(cls, fieldId);
      if (name) types[cls][name] = type;
    }
  }
  return { names, types, enterpriseTypes };
}

// Fixed-name enterprise flags in meta data 2 (processTaskEnterpriseColumns / processResourceEnterpriseColumns).
// For tasks MPXJ reuses the ENTERPRISE_FLAG2-5 masks for 6-9. Kept as is.
const TASK_ENTERPRISE_MASKS = [0x800, 0x1000, 0x2000, 0x4000, 0x8000, 0x1000, 0x2000, 0x4000, 0x8000,
  0x10000, 0x20000, 0x40000, 0x80000, 0x100000, 0x200000, 0x400000, 0x800000, 0x1000000, 0x2000000, 0x4000000];

function enterpriseFlagBits(cls) {
  if (cls === 'task') return TASK_ENTERPRISE_MASKS.map(mask => [29, mask]);
  if (cls === 'resource') return Array.from({ length: 20 }, (_, i) => [16, 0x10 * 2 ** i]);
  return [];
}

// Enterprise fields with a value: fixed-name ones first (ENTERPRISE_TEXT1...), then org-defined ones
// by index: [{ field, value }]. For the latter the enterprise map wins if it has the field,
// otherwise the main map (MPXJ reads the second after the first).
// metaData2: item meta data 2 (fixed-name flags of tasks and resources).
function readEnterpriseFields(fieldMap, enterpriseMap, read, metaData2, flagBits) {
  const result = [];
  const add = (field, value) => { if (isPopulated(value)) result.push({ field, value }); };
  for (const field of ENTERPRISE_FIELDS) {
    let value = fieldMap.has(field) ? read(fieldMap, field) : null;
    if (field.startsWith('ENTERPRISE_FLAG') && metaData2 && flagBits.length) {
      const [offset, mask] = flagBits[Number(field.slice(15)) - 1];
      value = (getInt(metaData2, offset) & mask) !== 0;
    }
    add(field, value);
  }
  const udf = new Set([...fieldMap.enterpriseNames(), ...(enterpriseMap?.enterpriseNames() ?? [])]);
  for (const field of [...udf].sort((a, b) => Number(a.slice(23)) - Number(b.slice(23)))) {
    add(field, enterpriseMap?.has(field) ? read(enterpriseMap, field) : read(fieldMap, field));
  }
  return result;
}


// --- src/mpp/tasks.js ---
// Tasks (TBkndTask): ID reordering, outline tree, relations (TBkndCons).
// Ported from MPXJ (MPP14Reader.processTaskData, createTaskMap, postProcessTasks, ConstraintFactory,
// MPPReader.read, TaskContainer.updateStructure, Task.generateWBS/generateOutlineNumber), LGPL-2.1.

const TASK_UNIQUE_ID_FIXED_OFFSET = 0;
const TASK_ID_FIXED_OFFSET = 4;
const NULL_TASK_BLOCK_SIZE = 16;
const EPOCH_DATE = '1983-12-31T00:00';

const RELATION_TYPES = ['FINISH_FINISH', 'FINISH_START', 'START_FINISH', 'START_START'];
const CONSTRAINT = { AS_LATE_AS_POSSIBLE: 1, START_NO_LATER_THAN: 5, FINISH_NO_LATER_THAN: 7 };

// Flag bits per Project version: [offset, mask] in the meta data.
function bitFlags(applicationVersion) {
  const v = applicationVersion ?? 0;
  if (v <= 14) return { milestone: [8, 0x20], manual: [8, 0x08] };
  if (v === 15) return { milestone: [10, 0x02], manual: [8, 0x80] };
  return { milestone: [10, 0x02], manual: [8, 0x80] };
}

const flag = (data, [offset, mask]) => data ? (getInt(data, offset) & mask) !== 0 : null;

const compareDates = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

function emptyTask(uid, id) {
  return {
    uid, id, name: null, outlineLevel: null, outlineNumber: null, wbs: null, duration: null, start: null, finish: null,
    percentComplete: null, work: null, remainingWork: null, summary: false, milestone: false, null: false, predecessors: [],
    actualStart: null, actualFinish: null, customFields: [], enterpriseFields: [], children: [], parent: null,
  };
}

// Unique ID -> fixed block index (createTaskMap): walks backwards skipping the first three
// items; deleted tasks stay in the map with a null index so they don't get picked up by mistake.
function createTaskMap(fieldMap, fixedMeta, fixedData, fixed2Data, varData) {
  const taskMap = new Map();
  const uniqueIdOffset = fieldMap.fixedDataOffset('UNIQUE_ID');
  const maxSize = fieldMap.maxFixedDataSize[0];
  for (let loop = fixedMeta.adjustedItemCount - 1; loop > 2; loop--) {
    const data = fixedItem(fixedData, loop);
    const data2 = fixedItem(fixed2Data, loop);
    if (!data || !data2) continue;
    const flags = getInt(fixedMeta.items[loop], 0);
    if ((flags & 0x02) !== 0) {
      const uid = getShort(data, TASK_UNIQUE_ID_FIXED_OFFSET);
      if (!taskMap.has(uid)) taskMap.set(uid, null);
    } else if (data.length === NULL_TASK_BLOCK_SIZE) {
      const uid = getInt(data, TASK_UNIQUE_ID_FIXED_OFFSET);
      if (!taskMap.has(uid)) taskMap.set(uid, loop);
    } else if (maxSize === 0 || Math.trunc((data.length * 100) / maxSize) > 75) {
      const uid = getInt(data, uniqueIdOffset);
      const hasVarData = (varData.meta.table.get(uid)?.size ?? 0) > 0;
      if (!taskMap.has(uid) || hasVarData) {
        if (!taskMap.has(uid) || (flags & 0x04) === 0) taskMap.set(uid, loop);
      }
    }
  }
  return taskMap;
}

class TaskList {
  constructor() {
    this.tasks = [];
    this.byUid = new Map();
    this.byId = new Map();
  }

  add(task) {
    this.tasks.push(task);
    this.byUid.set(task.uid, task);
    if (task.id !== null) this.byId.set(task.id, task);
  }

  remove(task) {
    this.tasks.splice(this.tasks.indexOf(task), 1);
    if (this.byUid.get(task.uid) === task) this.byUid.delete(task.uid);
    if (this.byId.get(task.id) === task) this.byId.delete(task.id);
  }

  setId(task, id) {
    if (this.byId.get(task.id) === task) this.byId.delete(task.id);
    task.id = id;
    this.byId.set(id, task);
  }
}

function readTaskRecords(ctx, fieldMap, table) {
  const fixedMeta = readFixedMeta(table.fixedMeta, 47);
  const maxSize = fieldMap.maxFixedDataSize[0];
  const fixedData = readFixedData(fixedMeta, table.fixedData, maxSize);
  const fixed2Meta = readFixedMeta(table.fixed2Meta, itemSizeMatching(fixedData, 92, 93, 94, 95, 96));
  const fixed2Data = readFixedData(fixed2Meta, table.fixed2Data);
  const varData = new VarData(readVarMeta12(table.varMeta), table.varData);
  const taskMap = createTaskMap(fieldMap, fixedMeta, fixedData, fixed2Data, varData);
  const flags = bitFlags(ctx.applicationVersion);
  const read = (name, uid, blocks) => fieldMap.read(name, uid, blocks, varData, ctx.calendar);
  const customFlags = customFlagBits('task', ctx.applicationVersion);
  const enterpriseFlags = enterpriseFlagBits('task');

  const list = new TaskList();
  const taskOrder = []; // [BigInt key, uid]
  const nullTaskOrder = new Map(); // id → uid
  let autoWBS = true;

  const addNullTask = (data) => {
    const id = getInt(data, TASK_ID_FIXED_OFFSET);
    if (!nullTaskOrder.has(id)) {
      const task = emptyTask(getInt(data, TASK_UNIQUE_ID_FIXED_OFFSET), id);
      task.null = true;
      list.add(task);
      nullTaskOrder.set(id, task.uid);
    }
  };

  for (const uid of [...taskMap.keys()].sort((a, b) => a - b)) {
    const offset = taskMap.get(uid);
    if (offset === null || offset < 0 || offset >= fixedData.items.length) continue;

    let data = fixedData.items[offset];
    const metaData = fixedMeta.items[offset];
    const id = getInt(data, fieldMap.fixedDataOffset('ID'));

    if (data.length === NULL_TASK_BLOCK_SIZE) {
      addNullTask(data);
      continue;
    }
    if (data.length < maxSize) {
      const padded = new Uint8Array(maxSize + 8);
      padded.set(data);
      data = padded;
    }
    const metaData2 = fixedItem(fixed2Meta, offset);
    const data2 = fixedItem(fixed2Data, offset);
    const blocks = [data, data2];

    // Duplicate ID: keep the one with var data (the "ghost" ones have none).
    const existing = list.byId.get(id);
    if (existing) {
      if (!varData.hasUniqueID(uid)) continue;
      if (existing.name === null) list.remove(existing);
    }

    const task = emptyTask(uid, id);
    task.name = read('NAME', uid, blocks);
    task.wbs = read('WBS', uid, blocks);
    task.outlineLevel = read('OUTLINE_LEVEL', uid, blocks);
    task.percentComplete = read('PERCENT_COMPLETE', uid, blocks);
    task.work = read('WORK', uid, blocks);
    task.remainingWork = read('REMAINING_WORK', uid, blocks);
    task.start = read('START', uid, blocks);
    task.finish = read('FINISH', uid, blocks);
    task.actualStart = read('ACTUAL_START', uid, blocks);
    task.actualFinish = read('ACTUAL_FINISH', uid, blocks);
    const created = read('CREATED', uid, blocks);
    const constraint = read('CONSTRAINT_TYPE', uid, blocks) ?? 0;
    const lateStart = read('LATE_START', uid, blocks);
    const lateFinish = read('LATE_FINISH', uid, blocks);
    const scheduledStart = read('SCHEDULED_START', uid, blocks);
    const scheduledFinish = read('SCHEDULED_FINISH', uid, blocks);
    const scheduledDuration = read('SCHEDULED_DURATION', uid, blocks);
    const manualDuration = read('MANUAL_DURATION', uid, blocks);
    // MPP14 has no index for the duration field: always missing before the fallback below.
    task.duration = null;

    task.milestone = flag(metaData, flags.milestone) ?? false;
    const manual = flag(metaData2, flags.manual) === true;

    if (task.start === null || (scheduledStart !== null && !manual)) task.start = scheduledStart;
    if (task.finish === null || (scheduledFinish !== null && !manual)) task.finish = scheduledFinish;
    if (task.duration === null || (scheduledDuration !== null && !manual)) task.duration = scheduledDuration;

    if (constraint === CONSTRAINT.AS_LATE_AS_POSSIBLE) {
      if (compareNullable(task.start, lateStart) < 0) task.start = lateStart;
      if (compareNullable(task.finish, lateFinish) < 0) task.finish = lateFinish;
    } else if (constraint === CONSTRAINT.START_NO_LATER_THAN || constraint === CONSTRAINT.FINISH_NO_LATER_THAN) {
      if (compareNullable(task.finish, task.start) < 0) task.finish = lateFinish;
    }

    if (task.wbs !== null) autoWBS = false;
    if (manual) task.duration = manualDuration;
    const readField = (map, name) => map.read(name, uid, blocks, varData, ctx.calendar);
    task.customFields = readCustomFields(fieldMap, readField, metaData, customFlags);
    task.enterpriseFields = readEnterpriseFields(fieldMap, ctx.enterpriseMaps?.task, readField, metaData2, enterpriseFlags);

    // No name and no valid dates: it's really a blank row.
    const missing = d => d === null || d === EPOCH_DATE;
    if (task.name === null && (missing(task.start) || missing(task.finish) || missing(created))) {
      addNullTask(data);
      continue;
    }

    list.add(task);
    if (!data2 || data2.length < 24) nullTaskOrder.set(task.id, task.uid);
    else taskOrder.push([getLong(data2, 16), task.uid]);
  }

  return { list, taskOrder, nullTaskOrder, autoWBS };
}

// Same as LocalDateTimeHelper.compare: null sorts before any date.
function compareNullable(a, b) {
  if (a === null && b === null) return 0;
  if (a === null) return -1;
  if (b === null) return 1;
  return compareDates(a, b);
}

// Rebuilds ID order from the file's sort index, inserting blank rows (postProcessTasks).
function renumber(list, taskOrder, nullTaskOrder) {
  const ordered = new Map();
  const nextIDIncrement = (Math.trunc(nullTaskOrder.size / 1000) + 1) * 2000;
  const hasUid0 = list.byUid.has(0);
  let nextID = hasUid0 ? 0 : nextIDIncrement;

  // Equal keys: last one inserted wins, like a TreeMap.
  const byKey = new Map();
  for (const [key, uid] of taskOrder) byKey.set(key, uid);
  const keys = [...byKey.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  for (const key of keys) {
    ordered.set(nextID, byKey.get(key));
    nextID += nextIDIncrement;
  }

  let insertionCount = 0;
  const offsetMap = new Map();
  for (const id of [...nullTaskOrder.keys()].sort((a, b) => a - b)) {
    const baseTarget = (id - insertionCount) * nextIDIncrement;
    let target = baseTarget;
    const previous = offsetMap.get(baseTarget);
    let offset = previous === undefined ? 0 : previous + 1;
    insertionCount++;
    while (ordered.has(target)) {
      offset++;
      if (offset === nextIDIncrement) throw new MppError('corrupt', 'The Project file is damaged: the task order cannot be rebuilt.');
      target = baseTarget - (nextIDIncrement - offset);
    }
    offsetMap.set(baseTarget, offset);
    ordered.set(target, nullTaskOrder.get(id));
  }

  nextID = hasUid0 ? 0 : 1;
  for (const position of [...ordered.keys()].sort((a, b) => a - b)) {
    const task = list.byUid.get(ordered.get(position));
    if (task) list.setId(task, nextID);
    nextID++;
  }
}

// Task relations (TBkndCons): 20-byte items with both task IDs, type and lag.
function readRelations(ctx, list) {
  const metaBytes = ctx.stream('   114/TBkndCons/FixedMeta');
  if (!metaBytes) return;
  const meta = readFixedMeta(metaBytes, 10);
  const fixed = readFixedDataWithSize(meta, 20, ctx.decryptedStream('   114/TBkndCons/FixedData'));
  const project15 = (ctx.applicationVersion ?? 0) > 14;
  const unitsOffset = project15 ? 18 : 14;
  const durationOffset = project15 ? 14 : 16;

  for (let loop = 0; loop < meta.itemCount; loop++) {
    const metaData = meta.items[loop];
    if (!metaData) break;
    if (getShort(metaData, 0) !== 0) continue;
    const index = fixed.offsets.indexOf(getInt(metaData, 4));
    if (index === -1) continue;
    const data = fixed.items[index];
    if (!data || data.length < 14) continue;
    const uid1 = getInt(data, 4);
    const uid2 = getInt(data, 8);
    if (uid1 === 0 || uid2 === 0 || uid1 === uid2) continue;
    const predecessor = list.byUid.get(uid1);
    const successor = list.byUid.get(uid2);
    if (!predecessor || !successor) continue;
    const type = RELATION_TYPES[getShort(data, 12)] ?? 'FINISH_START';
    const lag = adjustedDuration(ctx.calendar, getInt(data, durationOffset), durationTimeUnits(getShort(data, unitsOffset)));
    addPredecessor(successor, { task: predecessor, type, lag });
  }
}

// Minutes per unit using Duration.convertUnits defaults (8 h/day, 40 h/week, 20 days/month).
// No years: durationTimeUnits never returns them.
const MINUTES = {
  MINUTES: 1, HOURS: 60, DAYS: 480, WEEKS: 2400, MONTHS: 9600,
  ELAPSED_MINUTES: 1, ELAPSED_HOURS: 60, ELAPSED_DAYS: 1440, ELAPSED_WEEKS: 10080, ELAPSED_MONTHS: 43200,
};

function sameLag(a, b) {
  if (!a || !b) return a === b;
  const bValue = a.units === b.units ? b.value : (b.value * (MINUTES[b.units] ?? 1)) / (MINUTES[a.units] ?? 1);
  return Math.abs(a.value - bValue) < 0.00001;
}

// Only one identical relation between two tasks (RelationContainer.addPredecessor).
function addPredecessor(successor, relation) {
  for (const existing of successor.predecessors) {
    if (existing.task === relation.task) {
      if (existing.type === relation.type && sameLag(existing.lag, relation.lag)) return;
      break;
    }
  }
  successor.predecessors.push(relation);
}

// Outline tree from outline level, in ID order (TaskContainer.updateStructure).
function updateStructure(list, autoWBS) {
  const tasks = list.tasks;
  if (tasks.length <= 1) return;
  tasks.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
  const roots = [];
  let lastTask = null;
  let lastLevel = -1;

  const generate = (task, parent, field) => {
    let value;
    if (parent === null) {
      value = task.uid === 0 ? '0' : String(roots.length + 1);
    } else {
      value = parent[field];
      if (field === 'outlineNumber') {
        const index = value.lastIndexOf('.0');
        if (index !== -1) value = value.substring(0, index);
      }
      const count = parent.children.length + 1;
      value = value === '0' ? String(count) : `${value}.${count}`;
    }
    task[field] = value;
  };

  for (const task of tasks) {
    task.children = [];
    let parent = null;
    if (!task.null) {
      let level = task.outlineLevel ?? 0;
      if (lastTask !== null) {
        if (level === lastLevel) {
          parent = lastTask.parent;
          level = lastLevel;
        } else if (level > lastLevel) {
          parent = lastTask;
        } else {
          while (level <= lastLevel) {
            parent = lastTask.parent;
            if (parent === null) break;
            lastLevel = parent.outlineLevel ?? 0;
            lastTask = parent;
          }
        }
      }
      lastTask = task;
      lastLevel = level;
      if (autoWBS || task.wbs === null) generate(task, parent, 'wbs');
      generate(task, parent, 'outlineNumber');
    }
    task.parent = parent;
    if (parent === null) roots.push(task);
    else parent.children.push(task);
  }
}

// Drops relations pointing to an ancestor task (MPPReader.validationRelations).
function validateRelations(task) {
  task.predecessors = task.predecessors.filter(r => {
    const source = task.outlineNumber;
    const target = r.task.outlineNumber;
    return !(source !== null && target !== null && source.startsWith(`${target}.`));
  });
}

// Reads all tasks. Returns them in ID order, in model format.
function readTasks(ctx, fieldMap, table) {
  const { list, taskOrder, nullTaskOrder, autoWBS } = readTaskRecords(ctx, fieldMap, table);
  readRelations(ctx, list);
  renumber(list, taskOrder, nullTaskOrder);
  updateStructure(list, autoWBS);
  for (const task of list.tasks) {
    task.summary = task.children.length > 0;
    validateRelations(task);
  }
  return list.tasks;
}

// Project dates when missing from Props: first and last task date (ProjectFile).
function earliestStart(tasks) {
  let result = null;
  for (const t of tasks) {
    if (t.uid === 0) continue;
    const d = t.milestone ? (t.actualFinish ?? t.finish) : (t.actualStart ?? t.start);
    if (d !== null && (result === null || d < result)) result = d;
  }
  return result;
}

function latestFinish(tasks) {
  let result = null;
  for (const t of tasks) {
    if (t.uid === 0) continue;
    const d = t.actualFinish ?? t.finish;
    if (d !== null && (result === null || d > result)) result = d;
  }
  return result;
}


// --- src/mpp/resources.js ---
// Resources (TBkndRsc): name, type, initials, group, max units, standard rate.
// Ported from MPXJ (MPP14Reader.processResourceData, createResourceMap, MPPUtility.convertRateFromHours,
// RateHelper.convertFromHours, CostRateTableFactory, AvailabilityFactory, Resource.calculateStandardRate/
// calculateMaxUnits), LGPL-2.1.

// Dates as "UTC" milliseconds that stand for the file's local time (like MPXJ LocalDateTime).
const MINUTE_MS = 60000;
const START_DATE_NA = Date.UTC(1984, 0, 1);
const END_DATE_NA = Date.UTC(2049, 11, 31, 23, 59);
const tenths = (data, offset) => EPOCH_MS + getInt(data, offset) * 6000;

// Current PC time in the same format (MPXJ uses LocalDateTime.now()).
function localNow() {
  const d = new Date();
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds());
}

// Unique ID -> fixed block index. Like MPXJ: 2-byte ID, first occurrence wins.
function createResourceMap(fieldMap, fixedMeta, fixedData) {
  const resourceMap = new Map();
  const maxSize = fieldMap.maxFixedDataSize[0];
  const uniqueIdOffset = fieldMap.fixedDataOffset('UNIQUE_ID');
  for (let loop = 0; loop < fixedMeta.adjustedItemCount; loop++) {
    const data = fixedItem(fixedData, loop);
    if (!data || data.length < maxSize) continue;
    const uid = getShort(data, uniqueIdOffset);
    if (!resourceMap.has(uid)) resourceMap.set(uid, loop);
  }
  return resourceMap;
}

// Hourly amount -> rate in the given unit, rounded to 2 decimals (RateHelper.convertFromHours).
function rateFromHours(amount, units, calendar) {
  let value = amount;
  switch (units) {
    case 'MINUTES': value = value / 60; break;
    case 'DAYS': value = (value * calendar.minutesPerDay) / 60; break;
    case 'WEEKS': value = (value * calendar.minutesPerWeek) / 60; break;
    case 'MONTHS': value = (value * calendar.minutesPerDay * calendar.daysPerMonth) / 60; break;
    case 'YEARS': value = (value * calendar.minutesPerWeek * 52) / 60; break;
    default: break;
  }
  return { amount: Math.round(value * 100) / 100, units };
}

// Flat rates (material or cost resources): Project stores elapsed minutes, leave them in hours.
const rateUnits = units => (units === 'ELAPSED_MINUTES' ? 'HOURS' : units);

// Rate stored per hour -> rate in the unit the user picked.
function convertRateFromHours(rate, targetUnits, calendar) {
  if (!rate || !targetUnits) return rate;
  return rateFromHours(rate.amount, rateUnits(targetUnits), calendar);
}

// Standard rate in effect at `now` from cost rate table A (44-byte entries after a 16-byte header).
// No table: the resource's own rate applies, up to Project's max date.
function currentStandardRate(data, fallback, calendar, now) {
  if (!data) return now < END_DATE_NA ? fallback : null;
  const entries = [];
  for (let i = 16; i + 44 <= data.length; i += 44) {
    const format = getShort(data, i + 8);
    const units = format === 0xffff ? 'HOURS' : rateUnits(TIME_UNITS[format - 1] ?? 'DAYS');
    const rate = rateFromHours(getDouble(data, i), units, calendar);
    let end = tenths(data, i + 40);
    if (end > END_DATE_NA) end = END_DATE_NA;
    else if (new Date(end).getUTCMinutes() % 5 === 0) end -= MINUTE_MS;
    if (new Date(end).getUTCSeconds() !== 0) continue;
    entries.push({ end, rate });
  }
  entries.sort((a, b) => a.end - b.end);
  return entries.find(e => now < e.end)?.rate ?? null;
}

// Max units in effect at `now` from the availability table (20-byte entries after a 12-byte header;
// zero entries are skipped). No table: the resource's max units within
// "Available from / to" (model date format, missing = open-ended).
function currentMaxUnits(data, fallback, now, availableFrom = null, availableTo = null) {
  if (!data) {
    const from = availableFrom ? Date.parse(`${availableFrom}Z`) : START_DATE_NA;
    const to = availableTo ? Date.parse(`${availableTo}Z`) : END_DATE_NA;
    return now >= from && now <= to ? fallback : null;
  }
  const entries = [];
  const items = getShort(data, 0);
  for (let loop = 0, offset = 12; loop < items; loop++, offset += 20) {
    const units = getDouble(data, offset + 4);
    if (units === 0) continue;
    const start = Math.max(tenths(data, offset), START_DATE_NA);
    const end = Math.min(tenths(data, offset + 20) - MINUTE_MS, END_DATE_NA);
    entries.push({ start, end, units: units / 100 });
  }
  entries.sort((a, b) => a.start - b.start || a.end - b.end);
  for (const e of entries) {
    if (now < e.start) break;
    if (now <= e.end) return e.units;
  }
  return null;
}

// now: the instant used to pick the rate and units in effect (default: current PC time).
function readResources(ctx, fieldMap, table, now = localNow()) {
  const varData = new VarData(readVarMeta12(table.varMeta), table.varData);
  const fixedMeta = readFixedMeta(table.fixedMeta, 37);
  const fixedData = readFixedData(fixedMeta, table.encryptedStream('FixedData'));
  const fixed2Meta = readFixedMeta(table.fixed2Meta, itemSizeMatching(fixedData, 50, 51));
  const fixed2Data = readFixedData(fixed2Meta, table.encryptedStream('Fixed2Data'));
  const resourceMap = createResourceMap(fieldMap, fixedMeta, fixedData);

  // Resource type: flag bits in the meta data, at a different spot from Project 2013 on.
  const [typeOffset, typeMask] = (ctx.applicationVersion ?? 0) > 14 ? [12, 0x10] : [9, 0x02];
  const customFlags = customFlagBits('resource', ctx.applicationVersion);
  const enterpriseFlags = enterpriseFlagBits('resource');

  const resources = [];
  for (const uid of [...varData.meta.table.keys()].sort((a, b) => a - b)) {
    const offset = resourceMap.get(uid);
    if (offset === undefined) continue;
    const data = fixedItem(fixedData, offset);
    const blocks = [data, fixedItem(fixed2Data, offset)];
    const read = name => fieldMap.read(name, uid, blocks, varData, ctx.calendar);
    const metaData = fixedMeta.items[offset];
    const metaData2 = fixedItem(fixed2Meta, offset);
    const readField = (map, name) => map.read(name, uid, blocks, varData, ctx.calendar);

    let type;
    if ((metaData[typeOffset] & typeMask) !== 0) type = 'WORK';
    else type = metaData2 && (metaData2[8] & 0x10) !== 0 ? 'COST' : 'MATERIAL';

    resources.push({
      uid,
      id: getInt(data, fieldMap.fixedDataOffset('ID')),
      name: read('NAME'),
      type,
      initials: read('INITIALS'),
      group: read('GROUP'),
      maxUnits: currentMaxUnits(read('AVAILABILITY_DATA'), read('MAX_UNITS'), now, read('AVAILABLE_FROM'), read('AVAILABLE_TO')),
      standardRate: currentStandardRate(read('COST_RATE_A'),
        convertRateFromHours(read('STANDARD_RATE'), read('STANDARD_RATE_UNITS'), ctx.calendar), ctx.calendar, now),
      customFields: readCustomFields(fieldMap, readField, metaData, customFlags),
      enterpriseFields: readEnterpriseFields(fieldMap, ctx.enterpriseMaps?.resource, readField, metaData2, enterpriseFlags),
    });
  }
  return resources;
}


// --- src/mpp/assignments.js ---
// Assignments (TBkndAssn): task, resource, units, work, start, finish.
// Ported from MPXJ (MPP14Reader.processAssignmentData, ResourceAssignmentFactory.process,
// Task.addResourceAssignment/getExistingResourceAssignment), LGPL-2.1.

// Unique ID Project uses for "no resource".
const NULL_RESOURCE_ID = -65535;

// tasks/resources: already parsed lists (tasks need duration).
function readAssignments(ctx, fieldMap, table, tasks, resources) {
  const varData = new VarData(readVarMeta12(table.varMeta), table.varData);
  const fixedMeta = readFixedMeta(table.fixedMeta, 34);
  const fixedData = readFixedBlocks(110, table.encryptedStream('FixedData'));
  const fixed2Data = readFixedBlocks(48, table.encryptedStream('Fixed2Data'));
  const taskByUid = new Map(tasks.map(t => [t.uid, t]));
  const resourceUids = new Set(resources.map(r => r.uid));
  const maxSize = fieldMap.maxFixedDataSize[0];
  const indexByOffset = new Map(fixedData.offsets.map((offset, i) => [offset, i]));
  const seen = new Set(); // "task|resource" pairs already seen
  // Fallback var data keys for custom fields (MPP14Reader.ALTERNATE_VAR_DATA).
  const alternate = createVarDataFieldMap('assignment', ASSIGNMENT_ALTERNATE_KEYS);
  const customFlags = customFlagBits('assignment', ctx.applicationVersion);

  const assignments = [];
  for (let loop = 0; loop < fixedMeta.itemCount; loop++) {
    const meta = fixedItem(fixedMeta, loop);
    if (!meta || meta[0] !== 0) continue;
    const index = indexByOffset.get(getInt(meta, 4)) ?? -1;
    let data = fixedItem(fixedData, index);
    if (!data) continue;
    if (data.length < maxSize) {
      const padded = new Uint8Array(maxSize);
      padded.set(data);
      data = padded;
    }

    const uid = getInt(data, fieldMap.fixedDataOffset('UNIQUE_ID'));
    if (!varData.hasUniqueID(uid)) continue;
    const task = taskByUid.get(getInt(data, fieldMap.fixedDataOffset('TASK_UNIQUE_ID')));
    if (!task) continue;
    // Missing resource (or the "no resource" ID) means an unassigned entry. Only one per task,
    // same as one per resource.
    const rawResourceUid = getInt(data, fieldMap.fixedDataOffset('RESOURCE_UNIQUE_ID'));
    const resourceKey = resourceUids.has(rawResourceUid) ? rawResourceUid : null;
    const key = `${task.uid}|${resourceKey}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const blocks = [data, fixedItem(fixed2Data, index)];
    const readField = (map, name) => map.read(name, uid, blocks, varData, ctx.calendar);
    // MPXJ defaults (Task.addResourceAssignment), overridden by whatever the field map has.
    const values = { UNIQUE_ID: null, TASK_UNIQUE_ID: task.uid, RESOURCE_UNIQUE_ID: resourceKey, ASSIGNMENT_UNITS: 100, WORK: task.duration, START: null, FINISH: null };
    for (const name of Object.keys(values)) {
      if (fieldMap.has(name)) values[name] = fieldMap.read(name, uid, blocks, varData, ctx.calendar);
    }
    if (values.RESOURCE_UNIQUE_ID === NULL_RESOURCE_ID) values.RESOURCE_UNIQUE_ID = null;

    assignments.push({
      uid: values.UNIQUE_ID,
      taskUid: values.TASK_UNIQUE_ID,
      resourceUid: values.RESOURCE_UNIQUE_ID,
      units: values.ASSIGNMENT_UNITS,
      work: values.WORK,
      start: values.START,
      finish: values.FINISH,
      customFields: readCustomFields(fieldMap, readField, meta, customFlags, alternate),
      enterpriseFields: readEnterpriseFields(fieldMap, ctx.enterpriseMaps?.assignment, readField, null, []),
    });
  }
  return assignments;
}


// --- src/mpp/reader.js ---
// Entry point: from file bytes to the project model.
// Flow taken from MPXJ (MPP14Reader.populateMemberData, ProjectPropertiesReader), LGPL-2.1.

const PROJECT_DIR = '   114';

// Document properties first, then Project's own; empty string means missing.
function populated(value, fallback) {
  if (value) return value;
  const other = fallback();
  return other ? other : null;
}

function readProject(projectProps, index) {
  const summary = readPropertySetStrings(getStream(index, '\u0005SummaryInformation'));
  const docSummary = readPropertySetStrings(getStream(index, '\u0005DocumentSummaryInformation'));
  return {
    title: populated(summary.get(SUMMARY_PID.TITLE), () => projectProps.getUnicodeString(PropsKey.TITLE)),
    subject: populated(summary.get(SUMMARY_PID.SUBJECT), () => projectProps.getUnicodeString(PropsKey.SUBJECT)),
    author: populated(summary.get(SUMMARY_PID.AUTHOR), () => projectProps.getUnicodeString(PropsKey.AUTHOR)),
    company: populated(docSummary.get(DOC_SUMMARY_PID.COMPANY), () => projectProps.getUnicodeString(PropsKey.COMPANY)),
    manager: populated(docSummary.get(DOC_SUMMARY_PID.MANAGER), () => projectProps.getUnicodeString(PropsKey.MANAGER)),
    start: projectProps.getTimestamp(PropsKey.PROJECT_START_DATE),
    finish: projectProps.getTimestamp(PropsKey.PROJECT_FINISH_DATE),
    statusDate: projectProps.getTimestamp(PropsKey.STATUS_DATE),
  };
}

// Opens the file and sets up what every read needs (properties, encryption, stream index).
function openProject(bytes, CFB) {
  const { format, applicationName, container } = openMpp(bytes, CFB);
  const index = streamIndex(container);

  const rootProps = readProps14(getStream(index, 'Props14') ?? new Uint8Array());
  const passwordFlag = rootProps.getByte(PropsKey.PASSWORD_FLAG);
  // Open-password flag set but no encryption data: Project opens it without asking.
  if ((passwordFlag & 0x1) && rootProps.getByteArray(PropsKey.PROTECTION_PASSWORD_HASH)) {
    throw new MppError('password',
      'The file is password protected: open it in Project, remove the password (File › Info › Protect) and save it again.');
  }
  const code = rootProps.getByte(PropsKey.ENCRYPTION_CODE);
  const mask = passwordFlag !== 0 && code !== 0 ? 0xff - code : 0;

  const propsData = getStream(index, `${PROJECT_DIR}/Props`);
  if (!propsData) throw new MppError('corrupt', 'The Project file is incomplete or damaged (project properties are missing).');
  const projectProps = readProps14(decrypt(propsData, mask));

  // Project version (e.g. 16 for 2016/2019/2021/365), from "Microsoft.Project 16.0" (same pattern as CompObj in MPXJ).
  const match = /^Microsoft.Project.(\d+)\.0$/.exec(applicationName ?? '');
  const applicationVersion = match ? Number(match[1]) : null;

  // Project calendar settings used to convert durations.
  const calendar = {
    minutesPerDay: projectProps.getInt(PropsKey.MINUTES_PER_DAY),
    minutesPerWeek: projectProps.getInt(PropsKey.MINUTES_PER_WEEK),
    daysPerMonth: projectProps.getShort(PropsKey.DAYS_PER_MONTH),
    defaultDurationUnits: durationTimeUnits(projectProps.getShort(PropsKey.DURATION_UNITS)),
  };

  const ctx = {
    format, applicationName, applicationVersion, index, mask, projectProps, calendar,
    stream: path => getStream(index, path),
    decryptedStream: path => decrypt(getStream(index, path), mask),
  };
  // Custom field names and types before the field maps (like MPXJ processCustomFields):
  // enterprise field types are needed to size the fixed blocks.
  // Task/resource Props are encrypted like their data, assignment Props are not.
  ctx.customFieldInfo = readCustomFieldInfo([
    openTable(ctx, 'TBkndTask').encryptedStream('Props'),
    openTable(ctx, 'TBkndRsc').encryptedStream('Props'),
    openTable(ctx, 'TBkndAssn').stream('Props'),
  ]);
  // Org-defined enterprise field maps, per class.
  const enterpriseData = projectProps.getByteArray(PropsKey.ENTERPRISE_CUSTOM_FIELD_MAP);
  ctx.enterpriseMaps = Object.fromEntries(['task', 'resource', 'assignment']
    .map(cls => [cls, createEnterpriseFieldMap(enterpriseData, cls, ctx.customFieldInfo.enterpriseTypes)]));
  return ctx;
}

// Internal table (e.g. "TBkndTask"): fixed blocks and var data, unencrypted.
// Careful (MPP14Reader): in write-protected files the subfolder Props and the FixedData/Fixed2Data
// of resources (TBkndRsc) and assignments (TBkndAssn) are XOR-encrypted: use encryptedStream(name)
// for those. Task streams (TBkndTask) are never encrypted.
function openTable(ctx, dirName) {
  const dir = `${PROJECT_DIR}/${dirName}`;
  return {
    varMeta: getStream(ctx.index, `${dir}/VarMeta`),
    varData: getStream(ctx.index, `${dir}/Var2Data`),
    fixedMeta: getStream(ctx.index, `${dir}/FixedMeta`),
    fixedData: getStream(ctx.index, `${dir}/FixedData`),
    fixed2Meta: getStream(ctx.index, `${dir}/Fixed2Meta`),
    fixed2Data: getStream(ctx.index, `${dir}/Fixed2Data`),
    stream: name => getStream(ctx.index, `${dir}/${name}`),
    encryptedStream: name => decrypt(getStream(ctx.index, `${dir}/${name}`), ctx.mask),
  };
}

// Field map for a class, read from the project Props (first key found).
function fieldMapFor(ctx, cls) {
  const keys = {
    task: [PropsKey.TASK_FIELD_MAP, PropsKey.TASK_FIELD_MAP2],
    resource: [PropsKey.RESOURCE_FIELD_MAP, PropsKey.RESOURCE_FIELD_MAP2],
    assignment: [PropsKey.ASSIGNMENT_FIELD_MAP, PropsKey.ASSIGNMENT_FIELD_MAP2],
    relation: [PropsKey.RELATION_FIELD_MAP],
  }[cls];
  for (const key of keys) {
    const data = ctx.projectProps.getByteArray(key);
    if (data) return createFieldMap(data, cls, ctx.customFieldInfo.enterpriseTypes);
  }
  // MPXJ falls back to a default map here: not ported yet.
  throw new MppError('unsupported-structure', 'Unsupported internal file structure (the field map is missing).');
}

// Task in model format (no internal object references).
function taskModel(task) {
  return {
    uid: task.uid,
    id: task.id,
    name: task.name,
    outlineLevel: task.outlineLevel,
    outlineNumber: task.outlineNumber,
    wbs: task.wbs,
    duration: task.duration,
    start: task.start,
    finish: task.finish,
    percentComplete: task.percentComplete,
    work: task.work,
    remainingWork: task.remainingWork,
    summary: task.summary,
    milestone: task.milestone,
    null: task.null,
    predecessors: task.predecessors.map(r => ({ uid: r.task.uid, type: r.type, lag: r.lag })),
    customFields: task.customFields,
    enterpriseFields: task.enterpriseFields,
  };
}

// Reads the whole model: project, tasks, resources and assignments.
// propertiesOnly: project info only (like MPXJ readPropertiesOnly).
function readMpp(bytes, CFB, { propertiesOnly = false } = {}) {
  const ctx = openProject(bytes, CFB);
  const project = readProject(ctx.projectProps, ctx.index);
  if (propertiesOnly) return { format: ctx.format, applicationName: ctx.applicationName, project };
  const tasks = readTasks(ctx, fieldMapFor(ctx, 'task'), openTable(ctx, 'TBkndTask'));
  // Like MPXJ: project dates missing from Props -> first/last task date.
  project.start ??= earliestStart(tasks);
  project.finish ??= latestFinish(tasks);
  const resources = readResources(ctx, fieldMapFor(ctx, 'resource'), openTable(ctx, 'TBkndRsc'));
  const assignments = readAssignments(ctx, fieldMapFor(ctx, 'assignment'), openTable(ctx, 'TBkndAssn'), tasks, resources);
  return {
    format: ctx.format,
    applicationName: ctx.applicationName,
    project,
    tasks: tasks.map(taskModel),
    resources,
    assignments,
    customFieldNames: ctx.customFieldInfo.names,
    enterpriseFieldTypes: ctx.customFieldInfo.types,
  };
}

  return { readMpp: readMpp };
})();
