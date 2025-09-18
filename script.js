document.getElementById("searchForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const name = document.getElementById("personName").value;

  fetch("/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name })
  })
    .then(res => res.json())
    .then(data => {
      document.getElementById("searchedName").textContent = name;

      // Helper: Update links cleanly
      function updateLink(id, url) {
  const el = document.getElementById(id);
  if (!el) return; // Prevent null error

  if (url && url !== "Not found") {
    el.href = url;
    el.textContent = "View";
    el.style.pointerEvents = "auto";
  } else {
    el.href = "#";
    el.textContent = "Not found";
    el.style.pointerEvents = "none";
  }
}

      updateLink("linkedinLink", data.linkedin);
      updateLink("instaLink", data.instagram);
      updateLink("twitterLink", data.twitter); // Make sure this <a> exists in HTML

      // Update risk
      document.getElementById("riskScore").textContent = data.risk_score;
      document.getElementById("emailGuess").textContent = data.email || "N/A";
      document.getElementById("emailRep").textContent = data.emailrep.reputation || "Unknown";
      document.getElementById("leakedStatus").textContent = data.emailrep.details?.leaked ? "Yes" : "No";

      const bar = document.getElementById("riskBar");
      bar.style.width = data.risk_score + "%";
      bar.style.backgroundColor = data.risk_score >= 70 ? "#d00000" :
        data.risk_score >= 40 ? "#ffa200" : "#4caf50";

      document.getElementById("resultSection").style.display = "block";
      document.getElementById("graphsSection").style.display = "block";

      // 🔗 Social Graph
      const nodes = new vis.DataSet([
        { id: 1, label: name, shape: "dot", color: "#1a1a40", size: 30 },
        { id: 2, label: "LinkedIn", shape: "box", color: "#0077b5" },
        { id: 3, label: "Instagram", shape: "box", color: "#E1306C" },
        { id: 4, label: "Risk: " + data.risk_score, shape: "box", color: "#d00000" }
      ]);
      if (data.twitter && data.twitter !== "Not found") {
        nodes.add({ id: 5, label: "Twitter", shape: "box", color: "#1DA1F2" });
      }

      const edges = new vis.DataSet([
        { from: 1, to: 2 },
        { from: 1, to: 3 },
        { from: 1, to: 4 }
      ]);
      if (data.twitter && data.twitter !== "Not found") {
        edges.add({ from: 1, to: 5 });
      }

      const container = document.getElementById("networkGraph");
      const networkData = { nodes, edges };
      new vis.Network(container, networkData, {
        nodes: { font: { color: "#fff" } },
        edges: { color: "#aaa" },
        layout: { improvedLayout: true }
      });

      // 🕰️ Timeline
      const ctx = document.getElementById('timelineChart').getContext('2d');
      new Chart(ctx, {
        type: 'bar',
        data: {
          labels: ["2023", "2024", "Jan 2025", "Feb 2025", "Now"],
          datasets: [{
            label: 'Events / Mentions',
            data: [2, 5, 8, 4, 6],
            backgroundColor: '#1a1a40'
          }]
        },
        options: {
          scales: {
            y: { beginAtZero: true }
          }
        }
      });

      // 📊 Risk Comparison Graph
      const ctx2 = document.getElementById('riskGraphChart').getContext('2d');
      const modelRisk = data.model_risk || data.risk_score;
      const emailRisk = data.emailrep.details?.leaked ? 70 : 30;
      const finalRisk = data.risk_score;

      new Chart(ctx2, {
        type: 'bar',
        data: {
          labels: ['AI Model Risk', 'Email Leak Risk', 'Final Combined Score'],
          datasets: [{
            label: 'Risk %',
            data: [modelRisk, emailRisk, finalRisk],
            backgroundColor: ['#1a1a40', '#d00000', '#ffa200']
          }]
        },
        options: {
          scales: { y: { beginAtZero: true, max: 100 } }
        }
      });

    });
});
