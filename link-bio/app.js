(function () {
  var root = document.documentElement;
  var toggle = document.getElementById("themeToggle");
  var metaTheme = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    localStorage.setItem("gentech_bio_theme", theme);
    if (metaTheme) metaTheme.setAttribute("content", theme === "light" ? "#f3f7f4" : "#050a07");
  }

  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      applyTheme(next);
    });
  }

  // Modais fluidos (Lançamentos Apple e Como funciona a encomenda)
  var activeModal = null;

  function openModal(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.hidden = false;
    activeModal = el;
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    if (!activeModal) return;
    activeModal.hidden = true;
    activeModal = null;
    document.body.style.overflow = "";
  }

  document.querySelectorAll("[data-open-modal]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      openModal(btn.getAttribute("data-open-modal"));
    });
  });

  document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
    btn.addEventListener("click", closeModal);
  });

  document.querySelectorAll(".modal-backdrop").forEach(function (backdrop) {
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) closeModal();
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeModal();
  });

  // Pausa vídeo da capa quando sai da tela ou quando a aba fica em segundo plano
  var coverVideo = document.querySelector(".feature-media-video video");
  if (coverVideo && "IntersectionObserver" in window) {
    var videoVisible = true;
    var syncVideo = function () {
      if (videoVisible && !document.hidden) {
        var p = coverVideo.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        coverVideo.pause();
      }
    };
    new IntersectionObserver(function (entries) {
      videoVisible = entries[0].isIntersecting;
      syncVideo();
    }, { rootMargin: "80px 0px" }).observe(coverVideo);
    document.addEventListener("visibilitychange", syncVideo);
  }
})();
