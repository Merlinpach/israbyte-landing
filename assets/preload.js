document.documentElement.classList.add('premium-loading');setTimeout(()=>document.documentElement.classList.remove('premium-loading'),1500);
// The first paint of the service fallbacks must not show an already lit scene.
document.documentElement.setAttribute('data-local-light-preparing','');
setTimeout(()=>{if(!document.documentElement.hasAttribute('data-local-light-controller'))document.documentElement.removeAttribute('data-local-light-preparing')},6000);
