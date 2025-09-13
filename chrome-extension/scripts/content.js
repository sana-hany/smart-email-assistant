console.log("Email Writer Extension - Content Scripts Loaded");

function createAiButton() {
    const button = document.createElement('div');
    button.className = 'T-I J-J5-Ji aoO v7 T-I-atl L3';
    button.style.marginRight = '8px';
    button.innerHTML = 'AI Reply';
    button.setAttribute('role', 'button');
    button.setAttribute('data-tooltip', 'Generate AI Reply');
    return button;
}

function extractEmailContent() {
        const allDivs = document.querySelectorAll('div, span, p');
        let bestCandidate = null;
        let maxLength = 0;
        
        for (const element of allDivs) {
            const text = element.innerText?.trim();
            if (text && text.length > 50 && text.length < 5000) {
                if (!text.match(/^(Send|Reply|Forward|Delete|Archive)$/i)) {
                    if (text.length > maxLength) {
                        maxLength = text.length;
                        bestCandidate = element;
                    }
                }
            }
        }
        return bestCandidate?.innerText?.trim();
}

function findComposeToolBar() {
    const sendButton = document.querySelector('[data-tooltip*="Send"]');
    if (sendButton) {
        return sendButton.parentElement;
    }

    return null;
}

function injectButton() {
    const existingButton = document.querySelector('.ai-reply-button');
    if (existingButton) existingButton.remove();

    const toolbar = findComposeToolBar();
    if (!toolbar) {
        console.log("Toolbar not found");
        return;
    }

    console.log("Toolbar is found, creating AI button");

    const aiButton = createAiButton();
    aiButton.classList.add('ai-reply-button');

    aiButton.addEventListener('click', async () => {
        try {
            aiButton.innerHTML = 'Generating....';
            aiButton.disabled = true;

            const emailContent = extractEmailContent();
            const response = await fetch('http://localhost:8031/api/email/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    "emailContent": emailContent,
                    "tone": "Professional"
                })
            });

            if (!response.ok) {
                throw new Error('API Request Failed! ')
            }

            const generatedReply = await response.text();
            const composeBox = document.querySelector('[role="textbox"][g_editable="true"]');

            if (composeBox) {
                composeBox.focus();
                document.execCommand('insertText', false, generatedReply);
            } else {
                console.error('ComposeBox is not found');
            }
        } catch (error) {
            console.error(error);
            alert('Failed to generate the reply');
        } finally {
            aiButton.innerHTML = 'AI Reply';
            aiButton.disabled = false;
        }
    });

    toolbar.insertBefore(aiButton, toolbar.firstChild);
}

const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
        const addedNodes = Array.from(mutation.addedNodes);
        const hasComposeElements = addedNodes.some(node =>
            node.nodeType === Node.ELEMENT_NODE &&
            (node.matches('.aDg, .btC, [role="dialog"]')
                || node.querySelector('.aDg, .btC, [role="dialog"]'))
        );

        if (hasComposeElements) {
            console.log("Compose Window Detected!");
            setTimeout(injectButton, 500);
        }
    }
});

observer.observe(document.body, {
    childList: true,
    subtree: true
})