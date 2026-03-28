let icons = [];
        let selected = new Set();

        function loadSamples() {
            document.getElementById('urlInput').value = "google.com\napple.com\nfacebook.com\nnetflix.com\ngithub.com";
        }

        function startExtraction() {
            const input = document.getElementById('urlInput').value;
            const lines = [...new Set(input.split('\n').map(s => s.trim()).filter(s => s))];
            
            if (!lines.length) return;

            icons = lines.map(url => {
                let domain = url.replace(/^(https?:\/\/)?(www\.)?/, '').split('/')[0];
                return {
                    domain,
                    
                    url: `https://www.google.com/s2/favicons?domain=${domain}&sz=128`
                };
            });

            render();
            document.getElementById('resultsWrapper').classList.remove('hidden');
        }

        function render() {
            const grid = document.getElementById('iconGrid');
            grid.innerHTML = '';
            
            icons.forEach((item, i) => {
                const card = document.createElement('div');
                card.className = `glass p-6 rounded-2xl flex flex-col items-center cursor-pointer transition-all border-2 border-transparent hover:border-slate-300 dark:hover:border-slate-700 ${selected.has(i) ? 'card-active' : ''}`;
                card.onclick = () => toggleIcon(i);
                card.innerHTML = `
                    <img src="${item.url}" class="w-12 h-12 mb-3 pointer-events-none" onerror="this.src='https://www.google.com/s2/favicons?domain=example.com&sz=128'">
                    <span class="text-xs truncate w-full text-center opacity-70">${item.domain}</span>
                `;
                grid.appendChild(card);
            });
            updateBar();
        }

        function toggleIcon(i) {
            if (selected.has(i)) selected.delete(i);
            else selected.add(i);
            render();
        }

        function selectAll() {
            icons.forEach((_, i) => selected.add(i));
            render();
        }

        function clearAll() {
            selected.clear();
            document.getElementById('resultsWrapper').classList.add('hidden');
            document.getElementById('urlInput').value = '';
            render();
        }

        function updateBar() {
            const bar = document.getElementById('downloadBar');
            document.getElementById('selCount').innerText = selected.size;
            if (selected.size > 0) {
                bar.classList.remove('translate-y-full');
            } else {
                bar.classList.add('translate-y-full');
            }
        }

        async function downloadZip() {
            const btn = document.getElementById('dlBtn');
            btn.disabled = true;
            btn.innerText = "Processing...";

            const zip = new JSZip();
            const canvas = document.getElementById('canvas');
            const ctx = canvas.getContext('2d');

            for (let i of selected) {
                const item = icons[i];
                try {
                    
                    const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(item.url)}`;
                    const img = new Image();
                    img.crossOrigin = "anonymous";
                    
                    await new Promise((resolve, reject) => {
                        img.onload = resolve;
                        img.onerror = reject;
                        img.src = proxyUrl;
                    });

                    canvas.width = img.width;
                    canvas.height = img.height;
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    ctx.drawImage(img, 0, 0);
                    
                    const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
                    zip.file(`${item.domain.replace(/\./g, '_')}.png`, blob);
                } catch (err) {
                    console.error("Failed to fetch image via proxy", err);
                }
            }

            const content = await zip.generateAsync({type:"blob"});
            const link = document.createElement('a');
            link.href = URL.createObjectURL(content);
            link.download = `favicons-${Date.now()}.zip`;
            link.click();

            btn.disabled = false;
            btn.innerText = "Download ZIP";
        }