(function() {
        try {
          var saved = localStorage.getItem("aiverse_theme");
          var isDark = !saved || saved === "amoled" || saved === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches;
          document.documentElement.classList.toggle("dark", isDark);
          document.documentElement.style.backgroundColor = isDark ? "#0a0a0a" : "#ffffff";
          document.querySelector('meta[name="theme-color"]').content = isDark ? "#0a0a0a" : "#ffffff";
          var href = isDark ? "/icond.png" : "/iconl.png";
          var links = document.querySelectorAll("link[rel*='icon']:not([rel='apple-touch-icon'])");
          links.forEach(function(l) {
            l.removeAttribute("media");
            l.href = href;
          });
        } catch (e) {}
      })();
