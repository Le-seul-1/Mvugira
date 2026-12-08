"""Point d'entrée du package de configuration.

PyMySQL fournit une implémentation pure-Python de l'API ``MySQLdb`` utilisée
par Django. On l'enregistre avant tout accès à la base, ce qui évite d'avoir à
compiler ``mysqlclient`` (libmysqlclient-dev) sur les postes de développement.
"""
import pymysql

pymysql.install_as_MySQLdb()
