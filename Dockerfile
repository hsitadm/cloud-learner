# Cloud Learner — imagen para correr el sitio localmente.
# El sitio es estático y no tiene etapa de build: la imagen solo sirve los archivos con nginx.
FROM nginx:1.27-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html robots.txt sitemap.xml favicon.svg /usr/share/nginx/html/
COPY css /usr/share/nginx/html/css
COPY js /usr/share/nginx/html/js
COPY data /usr/share/nginx/html/data
COPY i18n /usr/share/nginx/html/i18n
COPY leccion /usr/share/nginx/html/leccion
COPY en /usr/share/nginx/html/en
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
