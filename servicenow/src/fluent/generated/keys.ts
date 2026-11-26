import '@servicenow/sdk/global'

declare global {
    namespace Now {
        namespace Internal {
            interface Keys extends KeysRegistry {
                explicit: {
                    approve_diagnostics: {
                        table: 'sys_ui_action'
                        id: 'c7283d8eaf5343e4907fa8c26ca2bb6f'
                    }
                    bom_json: {
                        table: 'sys_module'
                        id: 'cfaef3d1d3484ab59dd0cd052b6e1773'
                    }
                    diagnostics_api: {
                        table: 'sys_ws_definition'
                        id: '55b3ef464f7c40c0a7981a663639dfcc'
                    }
                    diagnostics_api_v1: {
                        table: 'sys_ws_version'
                        id: '39633a24eb314457ab76078280da5e01'
                    }
                    diagnostics_workflow: {
                        table: 'sys_script_include'
                        id: '642180639c01485aaf62ab430a66649a'
                    }
                    get_diagnostic_request: {
                        table: 'sys_ws_operation'
                        id: 'a593b32debbf4e11888aa393db4b4bc0'
                    }
                    package_json: {
                        table: 'sys_module'
                        id: '686a40bc81024fdbbbfd3bf58a8dcb6f'
                    }
                    put_diagnostic_analysis: {
                        table: 'sys_ws_operation'
                        id: '641b2af5584d49f1b9d4991d1cf39c64'
                    }
                    queue_diagnostics: {
                        table: 'sys_ui_action'
                        id: '43bb52ffe8c4441e8747f03dd19bf203'
                    }
                    reject_diagnostics: {
                        table: 'sys_ui_action'
                        id: '90db676dc21b48f6b674e9547172fdf7'
                    }
                    request_create: {
                        table: 'sys_security_acl'
                        id: '3860919222524a55932891fdba6487ba'
                    }
                    request_delete: {
                        table: 'sys_security_acl'
                        id: '5f8f68255c814aeab5470f5c10ab7462'
                    }
                    request_draft_write: {
                        table: 'sys_security_acl'
                        id: 'f48e79ee1b6e491bbfaf2748bee9e2f5'
                    }
                    request_field_create_default: {
                        table: 'sys_security_acl'
                        id: '608352f223e14d3984b5c581af875e91'
                    }
                    request_field_write_default: {
                        table: 'sys_security_acl'
                        id: 'ac5ea675f9d14aaa91046a0841d4b41a'
                    }
                    request_incident_create: {
                        table: 'sys_security_acl'
                        id: '7b61d01328ec4649994427d9ad6630bd'
                    }
                    request_incident_write: {
                        table: 'sys_security_acl'
                        id: '10d68a36dae245a9accb9b519baf76d8'
                    }
                    request_read: {
                        table: 'sys_security_acl'
                        id: '7bf33d6ad0df4782a0c46fb52b131ad6'
                    }
                    request_summary_create: {
                        table: 'sys_security_acl'
                        id: '5a18167ff48a48d29af13feebd74088d'
                    }
                    request_summary_write: {
                        table: 'sys_security_acl'
                        id: 'fc1de1e8ef6a46dd93670a74b013a0c4'
                    }
                    request_write: {
                        table: 'sys_security_acl'
                        id: 'f85c15f6a3a14d6798056f9a94fed99c'
                    }
                    'src_server_approve-action_js': {
                        table: 'sys_module'
                        id: 'fa822b70a31a457e9d7d9fb053217e02'
                    }
                    'src_server_diagnostics-workflow_js': {
                        table: 'sys_module'
                        id: '7d49c67e9c294af39550a1751c90f33f'
                    }
                    'src_server_get-request_js': {
                        table: 'sys_module'
                        id: '92dd8220031e4c4a94ffd7102b28fa51'
                    }
                    'src_server_put-analysis_js': {
                        table: 'sys_module'
                        id: '6ed1d767409d47bbad551bef060af7a3'
                    }
                    'src_server_queue-action_js': {
                        table: 'sys_module'
                        id: '404548251e934604ba175a8f1ebdf339'
                    }
                    'src_server_reject-action_js': {
                        table: 'sys_module'
                        id: '1655b8487a08462c80c12fd43942af2f'
                    }
                    worker_endpoint: {
                        table: 'sys_security_acl'
                        id: '6d438499cbbc4c1db3fd74bb9051281a'
                    }
                }
                composite: [
                    {
                        table: 'sys_dictionary'
                        id: '0be489bcb443483c8ef96d9a8ab11093'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'claim_id'
                        }
                    },
                    {
                        table: 'sys_security_acl_role'
                        id: '126f5c9e91ea4d60a538c16c8116feb4'
                        key: {
                            sys_security_acl: 'f85c15f6a3a14d6798056f9a94fed99c'
                            sys_user_role: {
                                id: '3dffcd88e5f948b99cd5176b9c045bc2'
                                key: {
                                    name: 'x_sned_diagnostics.analyst'
                                }
                            }
                        }
                    },
                    {
                        table: 'sys_ui_element'
                        id: '13ac3ea181c443da97b10e5b881602ae'
                        key: {
                            sys_ui_section: {
                                id: 'c12442b663b64541a4a01f0bc9ef66f5'
                                key: {
                                    name: 'x_sned_diagnostics_request'
                                    caption: 'Diagnostic request'
                                    view: {
                                        id: 'Default view'
                                        key: {
                                            name: 'NULL'
                                        }
                                    }
                                    sys_domain: 'global'
                                }
                            }
                            element: 'short_description'
                            position: '0'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '1770d436222a410bae4ff1d0930f8669'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'draft_note'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '2dec43468bc046c5bac6f299fcb97648'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'analysis_id'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_ui_action_role'
                        id: '2e4b0bc773244e88b6e49264d623331a'
                        key: {
                            sys_ui_action: '43bb52ffe8c4441e8747f03dd19bf203'
                            sys_user_role: {
                                id: '3dffcd88e5f948b99cd5176b9c045bc2'
                                key: {
                                    name: 'x_sned_diagnostics.analyst'
                                }
                            }
                        }
                    },
                    {
                        table: 'sys_security_acl_role'
                        id: '34855d2bd05948b7a3af7ca49b272343'
                        key: {
                            sys_security_acl: 'f85c15f6a3a14d6798056f9a94fed99c'
                            sys_user_role: {
                                id: 'd7e1c669d27543c495f81938bb9ca18a'
                                key: {
                                    name: 'x_sned_diagnostics.reviewer'
                                }
                            }
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '35e3f44b98904363b633638e1691848a'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'analysis_id'
                        }
                    },
                    {
                        table: 'sys_ui_form'
                        id: '397e3e0a05d845c5b22791f0ad023334'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            view: {
                                id: 'Default view'
                                key: {
                                    name: 'NULL'
                                }
                            }
                            sys_domain: 'global'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '3c0d669e3e644706b318d22ef3d68686'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'incident_number'
                        }
                    },
                    {
                        table: 'sys_user_role'
                        id: '3dffcd88e5f948b99cd5176b9c045bc2'
                        key: {
                            name: 'x_sned_diagnostics.analyst'
                        }
                    },
                    {
                        table: 'sys_security_acl_role'
                        id: '3f6952d2a4d64cf49ceb845468fe9dbd'
                        key: {
                            sys_security_acl: '5a18167ff48a48d29af13feebd74088d'
                            sys_user_role: {
                                id: '3dffcd88e5f948b99cd5176b9c045bc2'
                                key: {
                                    name: 'x_sned_diagnostics.analyst'
                                }
                            }
                        }
                    },
                    {
                        table: 'sys_ui_action_role'
                        id: '4146aa8ccf0c427e988e18450950899b'
                        key: {
                            sys_ui_action: 'c7283d8eaf5343e4907fa8c26ca2bb6f'
                            sys_user_role: {
                                id: 'd7e1c669d27543c495f81938bb9ca18a'
                                key: {
                                    name: 'x_sned_diagnostics.reviewer'
                                }
                            }
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '41bd9a486ff341d48f8c8145afdf7d57'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'state'
                        }
                    },
                    {
                        table: 'sys_choice'
                        id: '4367bcf97202488cb2ad3bfdf8f10f34'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'state'
                            value: 'posting'
                            language: 'en'
                            dependent_value: 'NULL'
                        }
                    },
                    {
                        table: 'sys_ui_element'
                        id: '497a0c4cc2524b79a7f6e2b796fdd546'
                        key: {
                            sys_ui_section: {
                                id: 'c12442b663b64541a4a01f0bc9ef66f5'
                                key: {
                                    name: 'x_sned_diagnostics_request'
                                    caption: 'Diagnostic request'
                                    view: {
                                        id: 'Default view'
                                        key: {
                                            name: 'NULL'
                                        }
                                    }
                                    sys_domain: 'global'
                                }
                            }
                            element: 'posted_at'
                            position: '7'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '4998b653e3fa46ffa8a31047362af1d1'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'reviewed_by'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '569c3c839f7c4225903f12cf671b9733'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'claim_id'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_security_acl_role'
                        id: '60235d26bc224d3fa91ee30ac4bccf15'
                        key: {
                            sys_security_acl: '10d68a36dae245a9accb9b519baf76d8'
                            sys_user_role: {
                                id: '3dffcd88e5f948b99cd5176b9c045bc2'
                                key: {
                                    name: 'x_sned_diagnostics.analyst'
                                }
                            }
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '643c1dfacd6d4c36be6614c30dee2ace'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'reviewed_by'
                        }
                    },
                    {
                        table: 'sys_choice'
                        id: '6673ef0e594c428887ebb24eeb72f17f'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'state'
                            value: 'rejected'
                            language: 'en'
                            dependent_value: 'NULL'
                        }
                    },
                    {
                        table: 'sys_security_acl_role'
                        id: '66e719b380c54214bf8881986017518c'
                        key: {
                            sys_security_acl: '3860919222524a55932891fdba6487ba'
                            sys_user_role: {
                                id: '3dffcd88e5f948b99cd5176b9c045bc2'
                                key: {
                                    name: 'x_sned_diagnostics.analyst'
                                }
                            }
                        }
                    },
                    {
                        table: 'sys_user_role'
                        id: '732f86237e2f4a3ba24f612cdb1ac92d'
                        key: {
                            name: 'x_sned_diagnostics.worker'
                        }
                    },
                    {
                        table: 'sys_choice'
                        id: '73ad541d094648c792809400c4cd5b6c'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'state'
                            value: 'posted'
                            language: 'en'
                            dependent_value: 'NULL'
                        }
                    },
                    {
                        table: 'ua_table_licensing_config'
                        id: '74b06b00b24a4709890505a234541f15'
                        key: {
                            name: 'x_sned_diagnostics_request'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '763cef3094564f2c9570994cd15154a7'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'posted_at'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_choice'
                        id: '78ef8889502046238ff62e17fed06dee'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'state'
                            value: 'review_pending'
                            language: 'en'
                            dependent_value: 'NULL'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '80f8673404e8482a97d3609ad21a7f05'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'attachment_id'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '84c2207327aa40d2a0b4263b85e5827a'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'mode'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '8c71258ef6c94626a4ae7b04deeb939f'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'short_description'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_ui_element'
                        id: '9043a290cd1a424bb6d011ef3918a72a'
                        key: {
                            sys_ui_section: {
                                id: 'c12442b663b64541a4a01f0bc9ef66f5'
                                key: {
                                    name: 'x_sned_diagnostics_request'
                                    caption: 'Diagnostic request'
                                    view: {
                                        id: 'Default view'
                                        key: {
                                            name: 'NULL'
                                        }
                                    }
                                    sys_domain: 'global'
                                }
                            }
                            element: 'reviewed_by'
                            position: '6'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '98e0e38a557744a38e2af3a0e294f450'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'NULL'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_choice'
                        id: '99c7ef9f5ceb4fb098528296638ab95f'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'state'
                            value: 'queued'
                            language: 'en'
                            dependent_value: 'NULL'
                        }
                    },
                    {
                        table: 'sys_ui_form_section'
                        id: '99f5bf423aa74e3b850003c1cd1a7cea'
                        key: {
                            sys_ui_form: {
                                id: '397e3e0a05d845c5b22791f0ad023334'
                                key: {
                                    name: 'x_sned_diagnostics_request'
                                    view: {
                                        id: 'Default view'
                                        key: {
                                            name: 'NULL'
                                        }
                                    }
                                    sys_domain: 'global'
                                }
                            }
                            sys_ui_section: {
                                id: 'c12442b663b64541a4a01f0bc9ef66f5'
                                key: {
                                    name: 'x_sned_diagnostics_request'
                                    caption: 'Diagnostic request'
                                    view: {
                                        id: 'Default view'
                                        key: {
                                            name: 'NULL'
                                        }
                                    }
                                    sys_domain: 'global'
                                }
                            }
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'a01922728aae4747850d4073c0b181e9'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'incident_number'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'a4436127502342c6b19e5639e9a03bf1'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'NULL'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'a599ad7b138e477cba5b42aa5d6ae27b'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'short_description'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'a91ef02ac3a24389a82be0f2d4a49fa8'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'posted_at'
                        }
                    },
                    {
                        table: 'sys_security_acl_role'
                        id: 'add77d9a2e5e4fd2959860922cbce092'
                        key: {
                            sys_security_acl: '7bf33d6ad0df4782a0c46fb52b131ad6'
                            sys_user_role: {
                                id: '3dffcd88e5f948b99cd5176b9c045bc2'
                                key: {
                                    name: 'x_sned_diagnostics.analyst'
                                }
                            }
                        }
                    },
                    {
                        table: 'sys_ui_element'
                        id: 'aecde8c2277f4a848da1c095e626fe8a'
                        key: {
                            sys_ui_section: {
                                id: 'c12442b663b64541a4a01f0bc9ef66f5'
                                key: {
                                    name: 'x_sned_diagnostics_request'
                                    caption: 'Diagnostic request'
                                    view: {
                                        id: 'Default view'
                                        key: {
                                            name: 'NULL'
                                        }
                                    }
                                    sys_domain: 'global'
                                }
                            }
                            element: 'mode'
                            position: '4'
                        }
                    },
                    {
                        table: 'sys_ui_action_role'
                        id: 'afc984a5306e407fabe135d79d01ab6e'
                        key: {
                            sys_ui_action: '90db676dc21b48f6b674e9547172fdf7'
                            sys_user_role: {
                                id: 'd7e1c669d27543c495f81938bb9ca18a'
                                key: {
                                    name: 'x_sned_diagnostics.reviewer'
                                }
                            }
                        }
                    },
                    {
                        table: 'sys_security_acl_role'
                        id: 'b002277e789e4459a2dc4bf0218edf10'
                        key: {
                            sys_security_acl: 'fc1de1e8ef6a46dd93670a74b013a0c4'
                            sys_user_role: {
                                id: '3dffcd88e5f948b99cd5176b9c045bc2'
                                key: {
                                    name: 'x_sned_diagnostics.analyst'
                                }
                            }
                        }
                    },
                    {
                        table: 'sys_choice'
                        id: 'b0f12bb35a88416e9192ef32fb0e66ac'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'state'
                            value: 'draft'
                            language: 'en'
                            dependent_value: 'NULL'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'bef31ab7ebba448a9d299f3b952a34bf'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'incident'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_ui_section'
                        id: 'c12442b663b64541a4a01f0bc9ef66f5'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            caption: 'Diagnostic request'
                            view: {
                                id: 'Default view'
                                key: {
                                    name: 'NULL'
                                }
                            }
                            sys_domain: 'global'
                        }
                    },
                    {
                        table: 'sys_security_acl_role'
                        id: 'c2cfa2e12f224fbab6a8b5d046673285'
                        key: {
                            sys_security_acl: '6d438499cbbc4c1db3fd74bb9051281a'
                            sys_user_role: {
                                id: '732f86237e2f4a3ba24f612cdb1ac92d'
                                key: {
                                    name: 'x_sned_diagnostics.worker'
                                }
                            }
                        }
                    },
                    {
                        table: 'sys_ui_element'
                        id: 'c38782ef35f04c4ebc832fd74c535c23'
                        key: {
                            sys_ui_section: {
                                id: 'c12442b663b64541a4a01f0bc9ef66f5'
                                key: {
                                    name: 'x_sned_diagnostics_request'
                                    caption: 'Diagnostic request'
                                    view: {
                                        id: 'Default view'
                                        key: {
                                            name: 'NULL'
                                        }
                                    }
                                    sys_domain: 'global'
                                }
                            }
                            element: 'state'
                            position: '2'
                        }
                    },
                    {
                        table: 'sys_choice_set'
                        id: 'c4bcdaf971154b1c89efd9676f4e8c65'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'state'
                        }
                    },
                    {
                        table: 'sys_ui_element'
                        id: 'c4ffe636a3184c12a738a99ee839696b'
                        key: {
                            sys_ui_section: {
                                id: 'c12442b663b64541a4a01f0bc9ef66f5'
                                key: {
                                    name: 'x_sned_diagnostics_request'
                                    caption: 'Diagnostic request'
                                    view: {
                                        id: 'Default view'
                                        key: {
                                            name: 'NULL'
                                        }
                                    }
                                    sys_domain: 'global'
                                }
                            }
                            element: 'incident'
                            position: '1'
                        }
                    },
                    {
                        table: 'sys_ui_element'
                        id: 'c515d13db76b4812b450b515ca4aa169'
                        key: {
                            sys_ui_section: {
                                id: 'c12442b663b64541a4a01f0bc9ef66f5'
                                key: {
                                    name: 'x_sned_diagnostics_request'
                                    caption: 'Diagnostic request'
                                    view: {
                                        id: 'Default view'
                                        key: {
                                            name: 'NULL'
                                        }
                                    }
                                    sys_domain: 'global'
                                }
                            }
                            element: 'draft_note'
                            position: '5'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'c6c0bee4789442f0b88199df873ff792'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'incident'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'c89d910fdc654b99b4dca9801a0f67d7'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'state'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'cdbffec2c66d4d8a839874fe2f7f05ad'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'mode'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_security_acl_role'
                        id: 'd3fd119500c34fe49a784e8c12945522'
                        key: {
                            sys_security_acl: '7b61d01328ec4649994427d9ad6630bd'
                            sys_user_role: {
                                id: '3dffcd88e5f948b99cd5176b9c045bc2'
                                key: {
                                    name: 'x_sned_diagnostics.analyst'
                                }
                            }
                        }
                    },
                    {
                        table: 'sys_db_object'
                        id: 'd6c2725fb4e24b208b6e9f126f21e763'
                        key: {
                            name: 'x_sned_diagnostics_request'
                        }
                    },
                    {
                        table: 'sys_user_role'
                        id: 'd7e1c669d27543c495f81938bb9ca18a'
                        key: {
                            name: 'x_sned_diagnostics.reviewer'
                        }
                    },
                    {
                        table: 'sys_ui_element'
                        id: 'df1c17a954754cc1a89d4a7fc62ecf3d'
                        key: {
                            sys_ui_section: {
                                id: 'c12442b663b64541a4a01f0bc9ef66f5'
                                key: {
                                    name: 'x_sned_diagnostics_request'
                                    caption: 'Diagnostic request'
                                    view: {
                                        id: 'Default view'
                                        key: {
                                            name: 'NULL'
                                        }
                                    }
                                    sys_domain: 'global'
                                }
                            }
                            element: 'analysis_id'
                            position: '3'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'e89e8efd8a0843b5ae86887dfd885bcd'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'draft_note'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'eee4549ae96142a29df7b4fb1b188cd8'
                        key: {
                            name: 'x_sned_diagnostics_request'
                            element: 'attachment_id'
                        }
                    },
                    {
                        table: 'sys_security_acl_role'
                        id: 'f7571e1131d7465dbdd86a54652cce37'
                        key: {
                            sys_security_acl: '7bf33d6ad0df4782a0c46fb52b131ad6'
                            sys_user_role: {
                                id: 'd7e1c669d27543c495f81938bb9ca18a'
                                key: {
                                    name: 'x_sned_diagnostics.reviewer'
                                }
                            }
                        }
                    },
                    {
                        table: 'sys_security_acl_role'
                        id: 'f7b1df5164954b5f833d5b1639e351be'
                        key: {
                            sys_security_acl: 'f48e79ee1b6e491bbfaf2748bee9e2f5'
                            sys_user_role: {
                                id: 'd7e1c669d27543c495f81938bb9ca18a'
                                key: {
                                    name: 'x_sned_diagnostics.reviewer'
                                }
                            }
                        }
                    },
                ]
            }
        }
    }
}
