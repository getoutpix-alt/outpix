(function(){
  var t=document.getElementById('toast'),tm;
  document.querySelectorAll('.soon').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();t.textContent='Coming soon. Follow us for the launch.';t.classList.add('on');clearTimeout(tm);tm=setTimeout(function(){t.classList.remove('on')},2200)})});
  // highlight the section in view
  var links=[].slice.call(document.querySelectorAll('.toc a')),map={};
  links.forEach(function(a){map[a.getAttribute('href').slice(1)]=a});
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){links.forEach(function(a){a.classList.remove('on')});var a=map[e.target.id];if(a){a.classList.add('on');if(window.innerWidth<900)a.parentNode.scrollTo({left:a.offsetLeft-40,behavior:'smooth'})}}})},{rootMargin:'-30% 0px -60% 0px'});
    document.querySelectorAll('.doc section[id]').forEach(function(s){io.observe(s)});
  }
})();
