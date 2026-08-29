const dots = document.querySelectorAll('.dots span');
const cards = document.querySelectorAll('.project-card');
let active = 1;
function pulseCarousel(){
  dots.forEach((dot, index) => dot.classList.toggle('active', index === active));
}
document.querySelector('.carousel-arrow.next')?.addEventListener('click', () => {
  active = (active + 1) % dots.length;
  pulseCarousel();
});
document.querySelector('.carousel-arrow.prev')?.addEventListener('click', () => {
  active = (active - 1 + dots.length) % dots.length;
  pulseCarousel();
});
document.querySelector('.contact-form')?.addEventListener('submit', (event) => {
  event.preventDefault();
  alert('Merci, votre message a bien été préparé.');
});
