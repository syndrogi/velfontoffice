// Films: keep the cover clean until play. Without JS the native controls show.
document.querySelectorAll(".film").forEach(function (film) {
  var video = film.querySelector("video");
  var play = film.querySelector(".film-play");
  // YouTube films load nothing from YouTube until play. Without JS the link opens it there.
  if (play.dataset.youtube) {
    play.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      var frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + play.dataset.youtube + "?autoplay=1&playsinline=1&rel=0";
      frame.title = film.querySelector("img").alt;
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.allowFullscreen = true;
      film.replaceChildren(frame);
      frame.focus();
    });
    return;
  }
  video.controls = false;
  play.hidden = false;
  play.addEventListener("click", function () {
    play.hidden = true;
    video.controls = true;
    video.focus();
    video.play();
  });
});

// Image-only works enlarge in place. Without JS the link opens the file.
(function () {
  var links = document.querySelectorAll(".is-image");
  if (!links.length) return;
  var viewer = document.createElement("dialog");
  viewer.className = "viewer";
  viewer.setAttribute("aria-label", "Enlarged image");
  viewer.innerHTML = '<button type="button" class="viewer-close" aria-label="Close image"><img alt=""></button>';
  document.body.appendChild(viewer);
  var big = viewer.querySelector("img");
  links.forEach(function (link) {
    link.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      big.src = link.href;
      big.alt = link.querySelector("img").alt;
      viewer.showModal();
    });
  });
  viewer.addEventListener("click", function () { viewer.close(); });
})();
