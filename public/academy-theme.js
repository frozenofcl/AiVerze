let saved;
      try { saved = localStorage.getItem("aiverse_theme"); } catch {}
      const system = matchMedia("(prefers-color-scheme: dark)");
      function applyTheme() {
        const light = saved === "light" || (saved === "system" && !system.matches);
        document.documentElement.style.colorScheme = light ? "light" : "dark";
        document.querySelector('meta[name="theme-color"]').content = light ? "#ffffff" : "#0a0a0a";
      }
      applyTheme();
      system.addEventListener("change", applyTheme);
