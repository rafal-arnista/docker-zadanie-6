FROM alpine:3.19 AS builder

WORKDIR /app

COPY frontend/*.html    ./
COPY frontend/css/          ./css/
COPY frontend/js/           ./js/

FROM nginx:1.25-alpine

RUN rm /etc/nginx/conf.d/default.conf

COPY nginx/default.conf /etc/nginx/conf.d/default.conf

COPY --from=builder /app /usr/share/nginx/html

RUN chmod -R 755 /usr/share/nginx/html && \
    mkdir -p /var/cache/nginx/stats

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
