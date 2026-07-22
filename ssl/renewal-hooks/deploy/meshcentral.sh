#!/bin/bash

cp /etc/letsencrypt/live/remoto.tmaxtecnologia.com.br/fullchain.pem \
/opt/meshcentral/meshcentral-data/webserver-cert-public.crt

cp /etc/letsencrypt/live/remoto.tmaxtecnologia.com.br/privkey.pem \
/opt/meshcentral/meshcentral-data/webserver-cert-private.key

chown meshcentral:meshcentral \
/opt/meshcentral/meshcentral-data/webserver-cert-*

chmod 600 \
/opt/meshcentral/meshcentral-data/webserver-cert-private.key

chmod 644 \
/opt/meshcentral/meshcentral-data/webserver-cert-public.crt

systemctl restart meshcentral
