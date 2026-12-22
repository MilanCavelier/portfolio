// Scroll to Footer Button

    document.getElementById('scroll_to_footer').addEventListener('click', () => {
    window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: 'smooth'
    });
    });