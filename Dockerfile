FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html duelopix-domino.html duelopix-xadrez.html sinuca.html /usr/share/nginx/html/
COPY lib/ /usr/share/nginx/html/lib/
COPY assets/ /usr/share/nginx/html/assets/
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
