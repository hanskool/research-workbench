// ReUI / shadcn primitives with the existing library's value-based event API.
import React, {createContext, useContext, useId} from 'react';
import {cn} from 'cn';
import {Button as UIButton} from './ui/button';
import {Input as UIInput} from './ui/input';
import {Textarea as UITextarea} from './ui/textarea';
import {Badge} from './ui/badge';
import {Switch as UISwitch} from './ui/switch';
import * as S from './ui/select';
import * as T from './ui/toggle-group';
import * as D from './ui/dialog';
import * as C from './ui/card';
import {X} from 'lucide-react';

export function Button({onPress,onClick,isDisabled,variant='primary',size='default',className,...props}){
 return <UIButton type="button" {...props} disabled={isDisabled||props.disabled} onClick={onPress||onClick} size={size} variant={variant==='primary'?'default':variant==='secondary'?'outline':variant} className={cn('button',className)}/>;
}
const Field=createContext(null);
export function TextField({children,className,value,onChange,name,isRequired,...props}){
 const id=useId();return <Field.Provider value={{id,value,onChange,name,required:isRequired,ariaLabel:props['aria-label']}}><div className={cn('text-field textfield',className)}>{children}</div></Field.Provider>;
}
export function Label({children,className,...props}){
 const field=useContext(Field);return <label htmlFor={field?.id} className={cn('label',className)} {...props}>{children}</label>;
}
function fieldProps(field,props){return field?{id:field.id,name:field.name,required:field.required,'aria-label':field.ariaLabel,...(field.value!==undefined?{value:field.value}:{}),...(field.onChange?{onChange:e=>field.onChange(e.target.value)}:{}),...props}:props;}
export function Input({className,...props}){return <UIInput className={cn('input',className)} {...fieldProps(useContext(Field),props)}/>;}
export function TextArea({className,...props}){return <UITextarea className={cn('textarea',className)} {...fieldProps(useContext(Field),props)}/>;}
export function Chip({className,size,...props}){
 const tone=className?.includes('teal')?'success-light':className?.includes('amber')?'warning-light':className?.includes('rose')?'destructive-light':className?.includes('blue')?'info-light':'secondary';
 return <Badge variant={tone} size="default" className={cn('chip',className)} {...props}/>;
}
const SwitchContext=createContext(null);
export function Switch({isSelected,onChange,children,className,size,...props}){
 const id=useId();return <SwitchContext.Provider value={{id,isSelected,onChange,props,size}}><div className={cn('switch',className)}><Field.Provider value={{id}}>{children}</Field.Provider></div></SwitchContext.Provider>;
}
Switch.Content=({children})=><div className="switch__content">{children}</div>;
Switch.Control=()=>{const s=useContext(SwitchContext);return <UISwitch size={s.size} id={s.id} checked={!!s.isSelected} onCheckedChange={s.onChange} {...s.props} className="switch__control"/>;};
Switch.Thumb=()=>null;

export function ToggleButtonGroup({selectedKeys,onSelectionChange,children,className,selectionMode,disallowEmptySelection,fullWidth,isDetached,size,...props}){
 return <T.ToggleGroup type="single" value={[...selectedKeys][0]} onValueChange={v=>{if(v)onSelectionChange(new Set([v]))}} spacing={1} className={cn('toggle-button-group',className)} {...props}>{children}</T.ToggleGroup>;
}
export function ToggleButton({id,className,...props}){return <T.ToggleGroupItem value={id} className={cn('toggle-button',className)} {...props}/>;}

const SelectContext=createContext(null);
export function Select({children,className,onChange,value,defaultValue,...props}){
 const id=useId();return <div className={cn('select',className)}><SelectContext.Provider value={id}><Field.Provider value={{id}}><S.Select value={value} defaultValue={defaultValue} onValueChange={onChange} {...props}>{children}</S.Select></Field.Provider></SelectContext.Provider></div>;
}
Select.Trigger=({children,...props})=><S.SelectTrigger id={useContext(SelectContext)} className="select__trigger" {...props}>{children}</S.SelectTrigger>;
Select.Value=()=> <S.SelectValue className="select__value"/>;
Select.Indicator=()=>null;
Select.Popover=({children,className,placement})=><S.SelectContent position="popper" align="start" className={cn('reui-popover',className)}>{children}</S.SelectContent>;
export function ListBox({children,items}){return <S.SelectGroup>{items?items.map(item=><React.Fragment key={item.id}>{children(item)}</React.Fragment>):children}</S.SelectGroup>;}
ListBox.Item=({id,textValue})=><S.SelectItem value={String(id)}>{textValue}</S.SelectItem>;
ListBox.ItemIndicator=()=>null;

export function Modal({isOpen,onOpenChange,children}){
 return <D.Dialog open={isOpen} onOpenChange={onOpenChange}>{React.Children.map(children,child=>child?.type===Button?<D.DialogTrigger asChild>{child}</D.DialogTrigger>:child)}</D.Dialog>;
}
Modal.Backdrop=({children})=>children;
Modal.Container=({children})=>children;
Modal.Dialog=({children,className,...props})=><D.DialogContent showCloseButton={false} aria-describedby={undefined} className={cn('modal',className)} {...props}>{children}</D.DialogContent>;
Modal.CloseTrigger=props=><D.DialogClose asChild><UIButton variant="ghost" size="icon-sm" className="modal__close-trigger" {...props}><X size={16}/></UIButton></D.DialogClose>;
Modal.Header=({className,...props})=><D.DialogHeader className={cn('modal__header',className)} {...props}/>;
Modal.Heading=({className,...props})=><D.DialogTitle className={cn('modal__heading',className)} {...props}/>;
Modal.Body=({className,...props})=><div className={cn('modal__body',className)} {...props}/>;
Modal.Footer=({className,...props})=><D.DialogFooter className={cn('modal__footer',className)} {...props}/>;
export const Card=C.Card;
Card.Header=C.CardHeader;
Card.Description=({className,...props})=><C.CardDescription className={cn('card__description',className)} {...props}/>;
Card.Content=C.CardContent;
Card.Footer=C.CardFooter;
