import React from 'react';
import {Search,X} from 'lucide-react';
import {InputGroup,InputGroupAddon,InputGroupInput,InputGroupButton} from './components/ui/input-group';
export default function SearchField({label,placeholder,value,onChange}){
 return <InputGroup className="library-search" aria-label={label}><InputGroupAddon><Search size={15} aria-hidden="true"/></InputGroupAddon><InputGroupInput aria-label={label} placeholder={placeholder} value={value} onChange={e=>onChange(e.target.value)}/>{value&&<InputGroupAddon align="inline-end"><InputGroupButton aria-label={label+' zurücksetzen'} size="icon-xs" onClick={()=>onChange('')}><X size={14}/></InputGroupButton></InputGroupAddon>}</InputGroup>;
}
